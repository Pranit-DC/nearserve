"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent } from "@/components/ui/card";
import { OnboardingFormSection } from "@/components/onboarding-blocks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ArrowLeft,
  LocateFixed,
  Loader2,
  MapPin,
  ArrowRight,
} from "lucide-react";
import { customerFormSchema, type CustomerFormData } from "@/lib/schema";
import OpenStreetMapInput from "@/components/ui/openstreetmap-input";
import { useLocation } from "@/hooks/use-location";
import { formatDisplayAddress } from "@/lib/location";

export default function CustomerDetailsPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<CustomerFormData>({
    resolver: zodResolver(customerFormSchema),
    defaultValues: {
      phone: "",
      address: "",
      city: "",
      state: "",
      country: "",
      postalCode: "",
    },
  });

  const { getCurrentPosition, status: geoStatus, place, error: geoError } = useLocation();

  const onSubmit = async (data: CustomerFormData) => {
    setIsLoading(true);

    // Store form data in sessionStorage for later use
    sessionStorage.removeItem("workerDetails");
    sessionStorage.setItem("customerDetails", JSON.stringify(data));

    // Navigate to preview page
    router.push("/onboarding/preview");

    setIsLoading(false);
  };

  // When geocode or browser location is available, set latitude/longitude into form data
  // Note: CustomerFormData already allows latitude/longitude (schema updated)
  const applyGeocode = (res: {
    displayName?: string;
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
  }) => {
    const addr = res?.address || {};
    setValue("address", res.displayName || formatDisplayAddress(addr) || "", { shouldValidate: true });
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

  return (
    <div>
      <div className="max-w-4xl mx-auto">
        {/* Header with motion */}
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
            <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground">
              Customer Profile Setup
            </h1>
            <p className="text-sm text-muted-foreground max-w-2xl">
              Tell us where you&apos;re located so we can connect you with
              nearby workers
            </p>
          </div>
        </div>

        {/* Form Content */}
        <div
        >
          <Card className="bg-card">
            <CardContent className="p-4 sm:p-6">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <OnboardingFormSection title="Contact and address" description="Add a phone number and the address you use for bookings.">

                  <div
                    className="space-y-4"
                  >
                    <div>
                      <label htmlFor="customer-phone" className="block text-sm font-semibold text-foreground mb-2">
                        Phone Number
                      </label>
                      <Input
                        id="customer-phone"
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
                        <p className="text-destructive text-sm mt-2">
                          {errors.phone.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="customer-address" className="block text-sm font-semibold text-foreground mb-2">
                        Full Address
                      </label>
                      <div className="flex flex-col gap-3 sm:flex-row">
                        <div className="flex-1">
                          <OpenStreetMapInput
                            id="customer-address"
                            value={watch("address")}
                            onChange={(v) => {
                              setValue("address", v, { shouldValidate: true });
                              setValue("latitude", undefined);
                              setValue("longitude", undefined);
                            }}
                            onSelect={applyGeocode}
                            placeholder="Search your address"
                            inputClassName="h-11 md:h-12 border-border bg-card focus:border-ring "
                          />
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={getCurrentPosition}
                          className="whitespace-nowrap h-11 md:h-12 px-4 border-border"
                          disabled={geoStatus === "locating"}
                        >
                          {geoStatus === "locating" ? (
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          ) : (
                            <LocateFixed className="h-4 w-4 mr-2" />
                          )}
                          <span className="hidden sm:inline">
                            Use my location
                          </span>
                          <span className="sm:hidden">Location</span>
                        </Button>
                      </div>
                      {geoError && <p role="alert" className="mt-2 text-sm text-destructive">{geoError}</p>}
                      {errors.address && (
                        <p className="text-destructive text-sm mt-2">
                          {errors.address.message}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                      <div
                      >
                        <label className="mb-2 block text-sm font-semibold" htmlFor="customer-city">City</label>
                        <Input
                          id="customer-city"
                          placeholder="City"
                          {...register("city")}
                          className="h-11 md:h-12 border-border bg-card focus:border-ring"
                        />
                        {errors.city && (
                          <p className="text-destructive text-sm mt-1">
                            {errors.city.message}
                          </p>
                        )}
                      </div>

                      <div
                      >
                        <label className="mb-2 block text-sm font-semibold" htmlFor="customer-state">State</label>
                        <Input
                          id="customer-state"
                          placeholder="State"
                          {...register("state")}
                          className="h-11 md:h-12 border-border bg-card focus:border-ring"
                        />
                        {errors.state && (
                          <p className="text-destructive text-sm mt-1">
                            {errors.state.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                      <div
                      >
                        <label className="mb-2 block text-sm font-semibold" htmlFor="customer-country">Country</label>
                        <Input
                          id="customer-country"
                          placeholder="Country"
                          {...register("country")}
                          className="h-11 md:h-12 border-border bg-card focus:border-ring"
                        />
                        {errors.country && (
                          <p className="text-destructive text-sm mt-1">
                            {errors.country.message}
                          </p>
                        )}
                      </div>

                      <div
                      >
                        <label className="mb-2 block text-sm font-semibold" htmlFor="customer-postalCode">Postal Code</label>
                        <Input
                          id="customer-postalCode"
                          placeholder="Postal Code"
                          {...register("postalCode")}
                          className="h-11 md:h-12 border-border bg-card focus:border-ring"
                        />
                        {errors.postalCode && (
                          <p className="text-destructive text-sm mt-1">
                            {errors.postalCode.message}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div
                    className="bg-blue-50/50 dark:bg-blue-950/20 p-5 md:p-6 rounded-xl border border-blue-200/50 dark:border-blue-400/20"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0 w-8 h-8 bg-accent rounded-full flex items-center justify-center">
                        <MapPin className="h-4 w-4 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-semibold text-blue-900 dark:text-blue-100 mb-1">
                          Why do we need your location?
                        </h3>
                        <p className="text-xs md:text-sm text-primary leading-relaxed">
                          We use your address to show you workers in your area
                          and help them understand where the job is located.
                          Your exact location is only shared with workers you
                          book.
                        </p>
                      </div>
                    </div>
                  </div>
                </OnboardingFormSection>

                {/* Submit Button */}
                <div
                  className="pt-6 border-t border-border"
                >
                    <Button
                      type="submit"
                      disabled={isLoading}
                      className="w-full bg-primary hover:bg-primary/90 text-primary-foreground h-11 md:h-12 px-6 md:px-8 shadow-lg"
                    >
                      {isLoading ? (
                        <Loader2 className="animate-spin h-4 w-4 mr-2" />
                      ) : null}
                      Continue to Preview
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
