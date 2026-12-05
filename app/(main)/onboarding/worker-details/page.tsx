"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { Card, CardContent } from "@/components/ui/card";
import { OnboardingFormSection, SetupChecklist } from "@/components/onboarding-blocks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { FileDropzone } from "@/components/ui/file-dropzone";
import {
  Loader2,
  ArrowLeft,
  ArrowRight,
  User,
  Wrench,
  MapPin,
  Camera,
  CheckCircle,
  Plus,
  X,
  LocateFixed,
  AlertCircle,
} from "lucide-react";
import { FaRupeeSign } from "react-icons/fa";
import { toast } from "sonner";
import OpenStreetMapInput from "@/components/ui/openstreetmap-input";
import { useLocation } from "@/hooks/use-location";
import { formatDisplayAddress } from "@/lib/location";
import { OnboardingSkeleton } from "@/components/ui/skeleton";

interface WorkerFormData {
  phone: string;
  aadharNumber: string;
  qualification: string;
  certificates: string[];
  skilledIn: string[];
  availableAreas: string[];
  yearsExperience: number;
  hourlyRate: number;
  minimumFee: number;
  profilePic: File[];
  bio: string;
  address: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
  latitude?: number;
  longitude?: number;
}

interface Step {
  id: number;
  title: string;
  description: string;
  icon: React.ElementType;
}

const steps: Step[] = [
  {
    id: 1,
    title: "Personal Info",
    description: "Basic details about you",
    icon: User,
  },
  {
    id: 2,
    title: "Skills & Services",
    description: "What you specialize in",
    icon: Wrench,
  },
  {
    id: 3,
    title: "Pricing",
    description: "Set your rates",
    icon: FaRupeeSign,
  },
  {
    id: 4,
    title: "Location",
    description: "Where you work",
    icon: MapPin,
  },
  {
    id: 5,
    title: "Profile",
    description: "Complete your profile",
    icon: Camera,
  },
];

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

const experienceLevels = [
  { range: "0-1", label: "New", description: "Just starting", years: 0 },
  { range: "2-5", label: "Experienced", description: "Few years", years: 3 },
  { range: "6-10", label: "Expert", description: "Many years", years: 8 },
  { range: "10+", label: "Master", description: "Very experienced", years: 10 },
];

export default function WorkerDetailsPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  // skeleton: show a brief onboarding skeleton while page initializes
  const [isPageLoading, setIsPageLoading] = useState(true);
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [customSkill, setCustomSkill] = useState("");
  const [selectedQualification, setSelectedQualification] = useState("");
  const [customQualification, setCustomQualification] = useState("");
  const [selectedExperience, setSelectedExperience] = useState<number | null>(
    null,
  );

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
    trigger,
    setValue,
    watch,
  } = useForm<WorkerFormData>({
    defaultValues: {
      phone: "",
      skilledIn: [],
      qualification: "",
      certificates: [],
      aadharNumber: "",
      yearsExperience: 0,
      hourlyRate: undefined,
      minimumFee: undefined,
      profilePic: [],
      bio: "",
      address: "",
      city: "",
      state: "",
      country: "",
      postalCode: "",
      availableAreas: [],
    },
  });

  useEffect(() => {
    register("address", { required: "Address is required", minLength: { value: 3, message: "Enter a complete address" } });
  }, [register]);

  // Geolocation hook for autofill
  const { getCurrentPosition, status: geoStatus, place, error: geoError } = useLocation();

  // Apply geocode result to form fields
  const applyGeocode = (res: {
    address?: {
      city?: string;
      state?: string;
      country?: string;
      postalCode?: string;
    };
    coords?: {
      lat?: number;
      lng?: number;
    };
    displayName?: string;
  }) => {
    const addr = res?.address || {};
    setValue("address", res?.displayName || formatDisplayAddress(addr) || "");
    if (addr.city) setValue("city", addr.city);
    if (addr.state) setValue("state", addr.state);
    if (addr.country) setValue("country", addr.country);
    if (addr.postalCode) setValue("postalCode", addr.postalCode);
    if (typeof res?.coords?.lat === "number") setValue("latitude", res.coords.lat);
    if (typeof res?.coords?.lng === "number") setValue("longitude", res.coords.lng);
  };

  useEffect(() => {
    if (!place || geoStatus !== "success") return;
    const address = place.address;
    setValue("address", place.displayName || formatDisplayAddress(address) || "", { shouldValidate: true });
    for (const field of ["city", "state", "country", "postalCode"] as const) {
      setValue(field, address?.[field] || "", { shouldValidate: true });
    }
    setValue("latitude", place.coords.lat);
    setValue("longitude", place.coords.lng);
  }, [place, geoStatus, setValue]);

  // Dismiss the skeleton quickly after mount for a smoother UX
  useEffect(() => {
    const t = setTimeout(() => setIsPageLoading(false), 350);
    return () => clearTimeout(t);
  }, []);
  const isLastStep = currentStep === steps.length;
  const isFirstStep = currentStep === 1;

  const addSkill = (skill: string) => {
    if (!selectedSkills.includes(skill)) {
      const updatedSkills = [...selectedSkills, skill];
      setSelectedSkills(updatedSkills);
      setValue("skilledIn", updatedSkills);
    }
  };

  const removeSkill = (skill: string) => {
    const updatedSkills = selectedSkills.filter((s) => s !== skill);
    setSelectedSkills(updatedSkills);
    setValue("skilledIn", updatedSkills);
  };

  const addCustomSkill = () => {
    if (customSkill.trim() && !selectedSkills.includes(customSkill.trim())) {
      addSkill(customSkill.trim());
      setCustomSkill("");
    }
  };

  // Format Aadhar number with dashes (XXXX-XXXX-XXXX)
  const formatAadharNumber = (value: string) => {
    // Remove all non-digit characters
    const digitsOnly = value.replace(/\D/g, "");

    // Limit to 12 digits
    const limitedDigits = digitsOnly.slice(0, 12);

    // Add dashes after every 4 digits
    let formatted = "";
    for (let i = 0; i < limitedDigits.length; i++) {
      if (i > 0 && i % 4 === 0) {
        formatted += "-";
      }
      formatted += limitedDigits[i];
    }

    return formatted;
  };

  const handleAadharChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatAadharNumber(e.target.value);
    setValue("aadharNumber", formatted);
  };

  const handleQualificationChange = (value: string) => {
    setSelectedQualification(value);
    if (value !== "other") {
      const selected = qualificationOptions.find((q) => q.value === value);
      setValue("qualification", selected?.label || value);
      setCustomQualification("");
    }
  };

  const handleExperienceSelect = (years: number) => {
    setSelectedExperience(years);
    setValue("yearsExperience", years);
  };

  const bioExamples = [
    "I am a plumber with 5 years experience. I can fix taps, pipes, and bathrooms. I work fast and clean.",
    "Experienced electrician. I do house wiring, fan installation, and repair work. Available for emergency calls.",
    "Professional painter with 3 years experience. I paint houses, offices and do wall designs. Quality work guaranteed.",
  ];

  const nextStep = async () => {
    // Custom validation for step 1
    if (currentStep === 1) {
      const phone = watch("phone");
      const phoneDigits = phone?.replace(/\D/g, "") || "";

      if (phoneDigits.length !== 10 || !phone?.match(/^[6-9]\d{9}$/)) {
        toast.error(
          "Phone number must be a valid 10-digit mobile number starting with 6-9",
        );
        return;
      }

      const aadhar = watch("aadharNumber");
      const digitsOnly = aadhar?.replace(/\D/g, "") || "";

      if (digitsOnly.length !== 12) {
        toast.error("Aadhar number must be 12 digits");
        return;
      }

      if (!selectedQualification) {
        toast.error("Please select your education level");
        return;
      }

      if (selectedExperience === null) {
        toast.error("Please select your experience level");
        return;
      }
    }

    // Custom validation for step 2
    if (currentStep === 2) {
      if (selectedSkills.length === 0) {
        toast.error("Please select at least one skill");
        return;
      }
    }

    const fieldsToValidate = getFieldsForStep(currentStep);
    const isValid = await trigger(fieldsToValidate);

    if (!isValid) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const getFieldsForStep = (step: number): (keyof WorkerFormData)[] => {
    switch (step) {
      case 1:
        return [
          "phone",
          "aadharNumber",
          "qualification",
          "yearsExperience",
          "bio",
        ];
      case 2:
        return ["skilledIn"];
      case 3:
        return ["hourlyRate", "minimumFee"];
      case 4:
        return ["address", "city", "state", "country", "postalCode"];
      case 5:
        return [];
      default:
        return [];
    }
  };

  const onSubmit = async (data: WorkerFormData) => {
    setIsLoading(true);

    try {
      // Store form data in sessionStorage for later use
      sessionStorage.removeItem("customerDetails");
      sessionStorage.setItem("workerDetails", JSON.stringify(data));

      // Navigate to previous work page
      router.push("/onboarding/previous-work");
    } catch (error) {
      console.error("Error submitting form:", error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isPageLoading) return <OnboardingSkeleton />;

  function adjustRate(field: "hourlyRate" | "minimumFee", minimum: number, direction: number) {
    const current = watch(field);
    const next = Number.isFinite(current) ? current + direction * 50 : minimum;
    setValue(field, Math.max(minimum, next), { shouldValidate: true, shouldDirty: true });
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-4">
        <div className="max-w-5xl mx-auto">
          {/* Header with ShimmerText */}
          <div
            className="mb-6 space-y-3"
          >
            <Button
              variant="ghost"
              onClick={() => router.push("/onboarding")}
              className="mb-2 text-muted-foreground hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Role Selection
            </Button>

            <div className="space-y-2">
              <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">
                Set up your worker profile
              </h1>
              <p className="text-sm text-muted-foreground max-w-2xl">
                Add your contact details, services, rates, and work area.
              </p>
            </div>
          </div>

          <SetupChecklist steps={steps} current={currentStep} />

          <div className="mt-5">
            <Card className="bg-card">
              <CardContent className="p-4 sm:p-6">
                <>
                  <div
                    key={currentStep}
                    className="motion-state-enter"
                  >
                    {currentStep === 1 && (
                      <OnboardingFormSection title="Personal Information" description="Tell us about your background and experience">

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                          <div
                            className="space-y-2"
                          >
                            <label htmlFor="worker-phone" className="block text-sm font-semibold text-foreground">
                              Phone Number
                            </label>
                            <Input id="worker-phone"
                              placeholder="10-digit mobile number"
                              {...register("phone")}
                              maxLength={10}
                              className="h-11 md:h-12 border-border bg-card focus:border-ring"
                              onChange={(e) => {
                                const value = e.target.value.replace(/\D/g, "");
                                setValue("phone", value);
                              }}
                            />
                            {errors.phone && (
                              <p className="text-destructive text-xs md:text-sm mt-1">
                                {errors.phone.message}
                              </p>
                            )}
                            {watch("phone") && watch("phone").length === 10 && (
                              <p className="text-success text-xs flex items-center gap-1">
                                <CheckCircle className="h-3 w-3" />
                                Valid phone number
                              </p>
                            )}
                          </div>

                          <div
                            className="space-y-2"
                          >
                            <label htmlFor="worker-id" className="block text-sm font-semibold text-foreground">
                              Aadhar Number
                            </label>
                            <Input id="worker-id"
                              placeholder="XXXX-XXXX-XXXX"
                              value={watch("aadharNumber") || ""}
                              onChange={handleAadharChange}
                              maxLength={14}
                              className="h-11 md:h-12 border-border bg-card focus:border-ring font-mono tracking-wider"
                            />
                            {errors.aadharNumber && (
                              <p className="text-destructive text-xs md:text-sm mt-1">
                                {errors.aadharNumber.message}
                              </p>
                            )}
                            {watch("aadharNumber") &&
                              watch("aadharNumber").replace(/\D/g, "")
                                .length === 12 && (
                                <p className="text-success text-xs flex items-center gap-1">
                                  <CheckCircle className="h-3 w-3" />
                                  Valid Aadhar number
                                </p>
                              )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                          <div
                            className="space-y-2"
                          >
                            <label htmlFor="worker-education" className="block text-sm font-semibold text-foreground">
                              Education
                            </label>

                            <select id="worker-education" value={selectedQualification}
                              onChange={(event) => handleQualificationChange(event.target.value)}
                              className="min-h-11 w-full rounded-md border bg-background px-2 text-sm">
                              <option value="" disabled>Select your education level</option>
                              {qualificationOptions.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                            </select>

                            {selectedQualification === "other" && (
                              <div
                              >
                                <Input
                                  placeholder="Enter your qualification"
                                  value={customQualification}
                                  onChange={(e) => {
                                    setCustomQualification(e.target.value);
                                    setValue("qualification", e.target.value);
                                  }}
                                  className="h-11 md:h-12 border-border bg-card focus:border-ring"
                                />
                              </div>
                            )}

                            {errors.qualification && (
                              <p className="text-destructive text-xs md:text-sm mt-1">
                                {errors.qualification.message}
                              </p>
                            )}
                          </div>
                        </div>

                        <div
                          className="space-y-3"
                        >
                          <label className="block text-sm font-semibold text-foreground">
                            Experience Level
                          </label>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {experienceLevels.map((level) => {
                              const isSelected =
                                selectedExperience === level.years;
                              return (
                                <Button variant="ghost"
                                  type="button"
                                  aria-pressed={isSelected}
                                  key={level.range}
                                  className={`rounded-md border p-3 text-left ${
                                    isSelected
                                      ? "border-primary bg-accent"
                                      : "hover:bg-muted"
                                  }`}
                                  onClick={() =>
                                    handleExperienceSelect(level.years)
                                  }
                                >
                                  <div
                                    className={`text-sm font-semibold ${
                                      isSelected
                                        ? "text-primary"
                                        : "text-foreground"
                                    }`}
                                  >
                                    {level.label}
                                  </div>
                                  <div
                                    className={`text-xs mt-0.5 ${
                                      isSelected
                                        ? "text-primary"
                                        : "text-muted-foreground"
                                    }`}
                                  >
                                    {level.range} years
                                  </div>
                                  {isSelected && (
                                    <CheckCircle className="h-4 w-4 text-primary mt-1" />
                                  )}
                                </Button>
                              );
                            })}
                          </div>
                        </div>

                        <div
                          className="space-y-3"
                        >
                          <label className="block text-sm font-semibold text-foreground">
                            About Yourself
                          </label>

                          {/* Tips Box */}
                          <div className="bg-muted p-3 rounded-lg border border-border">
                            <p className="text-sm font-semibold text-gray-800 dark:text-gray-300 mb-2">
                              What to write:
                            </p>
                            <ul className="text-sm text-gray-700 dark:text-gray-400 space-y-1">
                              <li>• Your work experience</li>
                              <li>• What services you provide</li>
                              <li>• Your special skills</li>
                            </ul>
                          </div>

                          {/* Example Templates */}
                          <div className="space-y-2">
                            <p className="text-xs font-semibold text-muted-foreground">
                              Examples - Click to use:
                            </p>
                            <div className="space-y-2">
                              {bioExamples.map((example, idx) => (
                                <Button variant="ghost"
                                  key={idx}
                                  type="button"
                                  onClick={() => setValue("bio", example)}
                                  className="w-full text-left p-2 text-xs bg-gray-50 dark:bg-gray-800/50 hover:bg-muted border border-border rounded-lg transition-colors"
                                >
                                  <span className="text-foreground">
                                    {example}
                                  </span>
                                </Button>
                              ))}
                            </div>
                          </div>

                          <Textarea
                            placeholder="Example: I am a plumber with 5 years experience. I can fix taps, pipes, bathrooms. I work fast and clean."
                            {...register("bio", {
                              required: "Please write about yourself",
                              minLength: {
                                value: 30,
                                message: "Please write at least 30 characters",
                              },
                            })}
                            className="min-h-28 border-border bg-card focus:border-ring resize-none"
                          />
                          <div className="flex justify-between items-center mt-1">
                            {errors.bio && (
                              <p className="text-destructive text-xs md:text-sm">
                                {errors.bio.message}
                              </p>
                            )}
                            <p
                              className={`text-xs ml-auto ${
                                (watch("bio")?.length || 0) >= 30
                                  ? "text-success"
                                  : "text-gray-400"
                              }`}
                            >
                              {watch("bio")?.length || 0}/500
                              {(watch("bio")?.length || 0) >= 30 && " ✓"}
                            </p>
                          </div>
                        </div>
                      </OnboardingFormSection>
                    )}

                    {currentStep === 2 && (
                      <OnboardingFormSection title="Skills & Services" description="What services do you provide?">

                        <div
                        >
                          <label className="block text-sm font-semibold text-foreground mb-3">
                            Select your skills
                          </label>

                          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2 md:gap-3 mb-4">
                            {popularSkills.map((skill) => (
                              <div
                                key={skill}
                              >
                                <Button variant="ghost" type="button" aria-pressed={selectedSkills.includes(skill)} className={`min-h-11 w-full rounded-md border px-2 py-1.5 text-sm font-medium ${
                                    selectedSkills.includes(skill)
                                      ? "border-primary bg-accent text-accent-foreground"
                                      : "hover:bg-muted"
                                  }`}
                                  onClick={() =>
                                    selectedSkills.includes(skill)
                                      ? removeSkill(skill)
                                      : addSkill(skill)
                                  }
                                >
                                  {skill}
                                  {selectedSkills.includes(skill) && (
                                    <X aria-hidden="true" className="ml-1 inline size-3" />
                                  )}
                                </Button>
                              </div>
                            ))}
                          </div>

                          <div className="flex flex-col gap-2 sm:flex-row">
                            <Input
                              placeholder="Add custom skill"
                              value={customSkill}
                              onChange={(e) => setCustomSkill(e.target.value)}
                              onKeyPress={(e) =>
                                e.key === "Enter" && addCustomSkill()
                              }
                              className="h-11 md:h-12 border-border bg-card focus:border-ring"
                            />
                            <Button
                              type="button"
                              onClick={addCustomSkill}
                              disabled={!customSkill.trim()}
                              className="bg-primary text-primary-foreground hover:bg-primary/90 h-11 md:h-12 px-4"
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>

                          {selectedSkills.length > 0 && (
                            <div
                              className="mt-4 p-4 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/50 dark:border-blue-400/20"
                            >
                              <p className="text-sm font-semibold text-foreground mb-2">
                                Selected skills ({selectedSkills.length}):
                              </p>
                              <div className="flex flex-wrap gap-2">
                                {selectedSkills.map((skill) => (
                                  <Badge
                                    key={skill}
                                    variant="default"
                                    className="bg-blue-600 text-white hover:bg-blue-700"
                                  >
                                    {skill}
                                    <X
                                      className="h-3 w-3 ml-1 cursor-pointer"
                                      onClick={() => removeSkill(skill)}
                                    />
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}

                          {selectedSkills.length === 0 && (
                            <div
                              className="flex items-center justify-center gap-2 text-sm mt-4 p-3 rounded-lg bg-blue-50 text-blue-900 border border-blue-100 dark:bg-blue-950/20 dark:text-blue-300 dark:border-blue-400/20"
                            >
                              <AlertCircle className="h-4 w-4 text-primary" />
                              <span>Select at least one skill to continue</span>
                            </div>
                          )}
                        </div>
                      </OnboardingFormSection>
                    )}

                    {currentStep === 3 && (
                      <OnboardingFormSection title="Set Your Rates" description="Configure your pricing to attract customers">

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                          <div
                            className="space-y-2"
                          >
                            <label htmlFor="worker-hourly-rate" className="block text-sm font-semibold text-foreground">
                              Hourly Rate (₹)
                            </label>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground z-10">
                                ₹
                              </span>
                              <Input id="worker-hourly-rate"
                                placeholder="500"
                                type="number"
                                step="50"
                                min="100"
                                className="h-11 md:h-12 pl-8 pr-24 border-border bg-card focus:border-ring [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                {...register("hourlyRate", {
                                  required: "Hourly rate is required",
                                  min: {
                                    value: 100,
                                    message: "Minimum rate is ₹100/hour",
                                  },
                                  valueAsNumber: true,
                                })}
                                onKeyDown={(event) => {
                                  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
                                    event.preventDefault();
                                    adjustRate("hourlyRate", 100, event.key === "ArrowUp" ? 1 : -1);
                                  }
                                }}
                              />
                              <div className="absolute inset-y-0 right-1 flex items-center">
                                <Button variant="ghost" type="button" className="rate-step" aria-label="Decrease hourly rate by 50 rupees"
                                  disabled={!(watch("hourlyRate") > 100)} onClick={() => adjustRate("hourlyRate", 100, -1)}>−</Button>
                                <Button variant="ghost" type="button" className="rate-step" aria-label="Increase hourly rate by 50 rupees"
                                  onClick={() => adjustRate("hourlyRate", 100, 1)}>+</Button>
                              </div>
                            </div>
                            {errors.hourlyRate && (
                              <p className="text-destructive text-xs md:text-sm">
                                {errors.hourlyRate.message}
                              </p>
                            )}
                            <p className="text-xs text-muted-foreground">
                              Competitive rates: ₹300-800/hour
                            </p>
                          </div>

                          <div
                            className="space-y-2"
                          >
                            <label htmlFor="worker-minimum-fee" className="block text-sm font-semibold text-foreground">
                              Minimum Job Fee (₹)
                            </label>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground z-10">
                                ₹
                              </span>
                              <Input id="worker-minimum-fee"
                                placeholder="1000"
                                type="number"
                                step="50"
                                min="200"
                                className="h-11 md:h-12 pl-8 pr-24 border-border bg-card focus:border-ring [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                {...register("minimumFee", {
                                  required: "Minimum fee is required",
                                  min: {
                                    value: 200,
                                    message:
                                      "Minimum fee should be at least ₹200",
                                  },
                                  valueAsNumber: true,
                                })}
                                onKeyDown={(event) => {
                                  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
                                    event.preventDefault();
                                    adjustRate("minimumFee", 200, event.key === "ArrowUp" ? 1 : -1);
                                  }
                                }}
                              />
                              <div className="absolute inset-y-0 right-1 flex items-center">
                                <Button variant="ghost" type="button" className="rate-step" aria-label="Decrease minimum job fee by 50 rupees"
                                  disabled={!(watch("minimumFee") > 200)} onClick={() => adjustRate("minimumFee", 200, -1)}>−</Button>
                                <Button variant="ghost" type="button" className="rate-step" aria-label="Increase minimum job fee by 50 rupees"
                                  onClick={() => adjustRate("minimumFee", 200, 1)}>+</Button>
                              </div>
                            </div>
                            {errors.minimumFee && (
                              <p className="text-destructive text-xs md:text-sm">
                                {errors.minimumFee.message}
                              </p>
                            )}
                            <p className="text-xs text-muted-foreground">
                              For small jobs regardless of time spent
                            </p>
                          </div>
                        </div>

                        <div
                          className="bg-accent p-4 md:p-5 rounded-xl border border-border"
                        >
                          <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                            <CheckCircle className="h-5 w-5 text-primary" />
                            Pricing Tips
                          </h3>
                          <ul className="text-sm text-muted-foreground space-y-2">
                            <li className="flex items-start gap-2">
                              <span className="h-2 w-2 rounded-full bg-blue-500 dark:bg-blue-400 mt-1.5 flex-shrink-0" />
                              <span>
                                Start competitive and adjust based on demand
                              </span>
                            </li>
                            <li className="flex items-start gap-2">
                              <span className="h-2 w-2 rounded-full bg-blue-500 dark:bg-blue-400 mt-1.5 flex-shrink-0" />
                              <span>
                                Higher rates often signal quality to customers
                              </span>
                            </li>
                            <li className="flex items-start gap-2">
                              <span className="h-2 w-2 rounded-full bg-blue-500 dark:bg-blue-400 mt-1.5 flex-shrink-0" />
                              <span>Consider rush job premiums</span>
                            </li>
                            <li className="flex items-start gap-2">
                              <span className="h-2 w-2 rounded-full bg-blue-500 dark:bg-blue-400 mt-1.5 flex-shrink-0" />
                              <span>Factor in travel time and materials</span>
                            </li>
                          </ul>
                        </div>
                      </OnboardingFormSection>
                    )}

                    {currentStep === 4 && (
                      <OnboardingFormSection title="Service Location" description="Where do you provide your services?">

                        <div className="space-y-4">
                          <div
                          >
                            <label htmlFor="worker-address" className="block text-sm font-semibold text-foreground mb-2">
                              Full Address
                            </label>
                            <div className="flex flex-col gap-2 sm:flex-row">
                              <div className="flex-1">
                                <OpenStreetMapInput id="worker-address"
                                  value={watch("address")}
                                  onChange={(v) => {
                                    setValue("address", v, { shouldValidate: true });
                                    setValue("latitude", undefined);
                                    setValue("longitude", undefined);
                                  }}
                                  onSelect={applyGeocode}
                                  placeholder="Street address, building name, etc."
                                  inputClassName="h-11 md:h-12 border-border bg-card focus:border-ring "
                                />
                              </div>
                              <Button
                                type="button"
                                variant="outline"
                                onClick={getCurrentPosition}
                                className="whitespace-nowrap h-11 md:h-12 border-border"
                                disabled={geoStatus === "locating"}
                              >
                                {geoStatus === "locating" ? (
                                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                ) : (
                                  <LocateFixed className="h-4 w-4 mr-2" />
                                )}
                                <span className="hidden md:inline">
                                  Use my location
                                </span>
                                <span className="md:hidden">Use location</span>
                              </Button>
                            </div>
                            {geoError && <p role="alert" className="mt-2 text-sm text-destructive">{geoError}</p>}
                            {errors.address && (
                              <p className="text-destructive text-xs md:text-sm mt-1">
                                {errors.address.message}
                              </p>
                            )}
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div
                              className="space-y-2"
                            >
                              <label htmlFor="worker-city" className="block text-sm font-semibold text-foreground">
                                City
                              </label>
                              <Input id="worker-city"
                                placeholder="Enter city name"
                                className="h-11 md:h-12 border-border bg-card focus:border-ring"
                                {...register("city", {
                                  required: "City is required",
                                })}
                              />
                              {errors.city && (
                                <p className="text-destructive text-xs md:text-sm mt-1">
                                  {errors.city.message}
                                </p>
                              )}
                            </div>

                            <div
                              className="space-y-2"
                            >
                              <label htmlFor="worker-state" className="block text-sm font-semibold text-foreground">
                                State
                              </label>
                              <Input id="worker-state"
                                placeholder="Enter state name"
                                className="h-11 md:h-12 border-border bg-card focus:border-ring"
                                {...register("state", {
                                  required: "State is required",
                                })}
                              />
                              {errors.state && (
                                <p className="text-destructive text-xs md:text-sm mt-1">
                                  {errors.state.message}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div
                              className="space-y-2"
                            >
                              <label htmlFor="worker-country" className="block text-sm font-semibold text-foreground">
                                Country
                              </label>
                              <Input id="worker-country"
                                placeholder="Enter country"
                                className="h-11 md:h-12 border-border bg-card focus:border-ring"
                                {...register("country", {
                                  required: "Country is required",
                                })}
                              />
                              {errors.country && (
                                <p className="text-destructive text-xs md:text-sm mt-1">
                                  {errors.country.message}
                                </p>
                              )}
                            </div>

                            <div
                              className="space-y-2"
                            >
                              <label htmlFor="worker-postal-code" className="block text-sm font-semibold text-foreground">
                                Postal Code
                              </label>
                              <Input id="worker-postal-code"
                                placeholder="Enter postal code"
                                className="h-11 md:h-12 border-border bg-card focus:border-ring"
                                {...register("postalCode", {
                                  required: "Postal code is required",
                                })}
                              />
                              {errors.postalCode && (
                                <p className="text-destructive text-xs md:text-sm mt-1">
                                  {errors.postalCode.message}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      </OnboardingFormSection>
                    )}

                    {currentStep === 5 && (
                      <OnboardingFormSection title="Complete Your Profile" description="Add a profile picture to build trust">

                        <div
                          className="space-y-4"
                        >
                          <label className="block text-sm font-semibold text-foreground mb-3 text-center">
                            Profile Picture (Optional)
                          </label>

                          <Controller
                            name="profilePic"
                            control={control}
                            render={({ field }) => (
                              <FileDropzone
                                accept="image/*"
                                maxSize={5 * 1024 * 1024}
                                onChange={(file) =>
                                  field.onChange(file ? [file] : [])
                                }
                              />
                            )}
                          />

                          <div
                            className="flex items-center justify-center gap-2 text-sm mt-3 p-3 rounded-lg bg-accent text-accent-foreground border border-border"
                          >
                            <Camera className="h-4 w-4 text-primary" />
                            <span>
                              Upload a clear, professional photo to increase
                              your booking chances by 3x
                            </span>
                          </div>
                        </div>

                        <div
                          className="bg-accent p-5 md:p-6 rounded-xl border border-border"
                        >
                          <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                            <CheckCircle className="h-5 w-5 text-primary" />
                            You&apos;re almost done!
                          </h3>
                          <p className="text-sm text-muted-foreground mb-4">
                            Your profile is looking great. Next, you&apos;ll be
                            able to showcase your previous work and start
                            receiving job requests.
                          </p>
                          <ul className="text-sm text-muted-foreground space-y-2">
                            <li className="flex items-center gap-2">
                              <CheckCircle className="h-4 w-4 text-primary" />
                              <span>Personal information completed</span>
                            </li>
                            <li className="flex items-center gap-2">
                              <CheckCircle className="h-4 w-4 text-primary" />
                              <span>Skills and services added</span>
                            </li>
                            <li className="flex items-center gap-2">
                              <CheckCircle className="h-4 w-4 text-primary" />
                              <span>Pricing configured</span>
                            </li>
                            <li className="flex items-center gap-2">
                              <CheckCircle className="h-4 w-4 text-primary" />
                              <span>Location details provided</span>
                            </li>
                          </ul>
                        </div>
                      </OnboardingFormSection>
                    )}
                  </div>
                </>

                {/* Navigation Buttons */}
                <div className="flex justify-between items-center mt-6 md:mt-8 pt-6 border-t border-border">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={prevStep}
                    disabled={isFirstStep}
                    className="border-border h-11 md:h-12 px-4 md:px-6"
                  >
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    <span className="hidden sm:inline">Previous</span>
                    <span className="sm:hidden">Back</span>
                  </Button>

                  {isLastStep ? (
                      <Button
                        type="button"
                        onClick={handleSubmit(onSubmit)}
                        disabled={isLoading}
                        className="bg-primary hover:bg-primary/90 text-primary-foreground h-11 md:h-12 px-6 md:px-8 shadow-lg ml-4"
                      >
                        {isLoading ? (
                          <Loader2 className="animate-spin h-4 w-4 mr-2" />
                        ) : null}
                        Complete Setup
                        <ArrowRight className="h-4 w-4 ml-2" />
                      </Button>
                  ) : (
                    <Button
                      type="button"
                      onClick={nextStep}
                      className="bg-primary hover:bg-primary/90 text-primary-foreground h-11 md:h-12 px-6 md:px-8 shadow-lg"
                    >
                      Next
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
