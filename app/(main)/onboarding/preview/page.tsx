"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Camera, User } from "lucide-react";
import { setUserRole } from "@/app/api/actions/onboarding";
import useFetch from "@/hooks/use-fetch";
import { useAuth } from "@/contexts/AuthContext";

type OnboardingResponse = {
  success: boolean;
  redirect?: string;
  error?: string;
};

type WorkerDetails = {
  phone?: string;
  aadharNumber: string;
  qualification: string;
  certificates: string[];
  skilledIn: string[];
  availableAreas: string[];
  yearsExperience: number;
  hourlyRate: number;
  minimumFee: number;
  profilePic?: File[];
  bio?: string;
  address: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
};

type CustomerDetails = {
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
};

type PreviousWork = {
  id: string;
  title: string;
  description: string;
  images?: File[];
  category?: string;
  dateCompleted?: string;
  duration?: string;
  complexity?: string;
  costRange?: string;
  // Keep backward compatibility
  imageUrl?: string;
};

function formatPhone(phone?: string) {
  if (!phone) return "";
  const cleaned = String(phone).replace(/\D/g, "");
  if (cleaned.length === 10) {
    return `+91 ${cleaned.replace(/(\d{5})(\d{5})/, "$1 $2")}`;
  }
  if (cleaned.length === 12 && cleaned.startsWith("91")) {
    return `+${cleaned.slice(0, 2)} ${cleaned.slice(2)}`;
  }
  return phone;
}

function PreviewImage({ source, alt, profile = false }: { source?: string | File[]; alt: string; profile?: boolean }) {
  const [url, setURL] = useState<string>();
  const [error, setError] = useState(false);

  useEffect(() => {
    setError(false);
    if (typeof source === "string") {
      setURL(source);
      return;
    }
    const file = source?.[0];
    if (!(file instanceof File)) {
      setURL(undefined);
      return;
    }
    const objectURL = URL.createObjectURL(file);
    setURL(objectURL);
    return () => URL.revokeObjectURL(objectURL);
  }, [source]);

  const Icon = profile ? User : Camera;
  return url && !error ? (
    <Image src={url} alt={alt} width={profile ? 128 : 400} height={profile ? 128 : 250}
      className={profile ? "size-14 rounded-full border object-cover" : "aspect-video w-full object-cover"}
      onError={() => setError(true)} unoptimized={url.startsWith("blob:")} />
  ) : (
    <div className={profile ? "grid size-14 place-items-center rounded-full border bg-muted" : "grid aspect-video place-items-center bg-muted"} aria-label={profile ? "No profile photo" : "No project photo"}>
      <Icon aria-hidden="true" className="size-5 text-muted-foreground" />
    </div>
  );
}

export default function PreviewPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [workerDetails, setWorkerDetails] = useState<WorkerDetails | null>(
    null,
  );
  const [customerDetails, setCustomerDetails] =
    useState<CustomerDetails | null>(null);
  const [previousWorks, setPreviousWorks] = useState<PreviousWork[]>([]);
  const [isWorker, setIsWorker] = useState(false);

  const {
    loading,
    data,
    error,
    fn: submitUserRole,
  } = useFetch<[FormData], OnboardingResponse>(setUserRole);

  // Get user's full name
  const userName = user?.displayName || "Professional";

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Check if user is worker or customer based on stored data
    const storedWorkerDetails = sessionStorage.getItem("workerDetails");
    const storedCustomerDetails = sessionStorage.getItem("customerDetails");
    const storedPreviousWorks = sessionStorage.getItem("previousWorks");

    if (storedWorkerDetails) {
      setWorkerDetails(JSON.parse(storedWorkerDetails));
      setIsWorker(true);
      if (storedPreviousWorks) {
        setPreviousWorks(JSON.parse(storedPreviousWorks));
      }
    } else if (storedCustomerDetails) {
      setCustomerDetails(JSON.parse(storedCustomerDetails));
      setIsWorker(false);
    } else {
      // No data found, redirect to onboarding
      router.push("/onboarding");
    }
  }, [router]);

  useEffect(() => {
    if (data?.success && data.redirect) {
      // Clear session storage
      if (typeof window !== "undefined") {
        sessionStorage.removeItem("workerDetails");
        sessionStorage.removeItem("customerDetails");
        sessionStorage.removeItem("previousWorks");
      }

      router.push(data.redirect);
    }
  }, [data, router]);
  const handleSubmit = async () => {
    if (!workerDetails && !customerDetails) return;

    // Create profile
    const formData = new FormData();

    if (isWorker && workerDetails) {
      formData.append("role", "WORKER");
      Object.entries(workerDetails).forEach(([key, val]) => {
        if (Array.isArray(val)) {
          formData.append(key, JSON.stringify(val));
        } else if (val !== undefined && val !== null) {
          formData.append(key, String(val));
        }
      });

      // Add previous works if any
      if (previousWorks.length > 0) {
        formData.append("previousWorks", JSON.stringify(previousWorks));
      }
    } else if (customerDetails) {
      formData.append("role", "CUSTOMER");
      Object.entries(customerDetails).forEach(([key, val]) => {
        formData.append(key, String(val));
      });
    }

    await submitUserRole(formData);
  };

  const handleBack = () => {
    if (isWorker) {
      router.push("/onboarding/previous-work");
    } else {
      router.push("/onboarding/customer-details");
    }
  };

  if (!workerDetails && !customerDetails) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto text-center">
          <div className="text-gray-400">Loading...</div>
        </div>
      </div>
    );
  }

  const profile = isWorker ? workerDetails : customerDetails;
  if (!profile) return null;

  const address = [profile.address, profile.city, profile.state, profile.postalCode, profile.country].filter(Boolean).join(", ");
  const worker = isWorker ? workerDetails : null;
  const fields = [
    { label: "Phone", value: formatPhone(profile.phone) },
    { label: "Address", value: address },
    ...(worker ? [
      { label: "Education", value: worker.qualification },
      { label: "Experience", value: `${worker.yearsExperience} years` },
      { label: "Hourly rate", value: `₹${worker.hourlyRate}` },
      { label: "Minimum fee", value: `₹${worker.minimumFee}` },
      { label: "Skills", value: worker.skilledIn.join(", ") },
      { label: "Service areas", value: worker.availableAreas.join(", ") },
      { label: "About", value: worker.bio },
    ] : []),
  ].filter(({ value }) => value);

  return (
    <section className="mx-auto max-w-4xl space-y-5">
      <Button type="button" variant="ghost" onClick={handleBack} className="min-h-11 px-2"><ArrowLeft />{isWorker ? "Back to portfolio" : "Back to details"}</Button>
      <header className="space-y-1">
        <h1 className="text-3xl">Review your profile</h1>
        <p className="text-sm text-muted-foreground">Check these details before saving your profile.</p>
      </header>
      <div className="overflow-hidden rounded-lg border bg-card">
        <header className="flex items-center gap-3 border-b px-4 py-4 sm:px-6">
          <PreviewImage source={worker?.profilePic} alt={userName} profile />
          <div><h2 className="text-lg">{userName}</h2><p className="text-sm text-muted-foreground">{isWorker ? "Worker profile" : "Customer profile"}</p></div>
        </header>
        <dl className="divide-y">
          {fields.map(({ label, value }) => (
            <div key={label} className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[10rem_minmax(0,1fr)] sm:px-6">
              <dt className="font-medium text-muted-foreground">{label}</dt>
              <dd className="whitespace-pre-wrap break-words">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      {isWorker && previousWorks.length > 0 && (
        <section className="space-y-3" aria-labelledby="profile-portfolio">
          <h2 id="profile-portfolio" className="text-lg">Portfolio</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {previousWorks.map((work) => (
              <li key={work.id} className="overflow-hidden rounded-lg border bg-card">
                <PreviewImage source={work.imageUrl || work.images} alt={work.title} />
                <div className="space-y-1 p-3">
                  <h3 className="text-sm">{work.title}</h3>
                  {[work.category, work.complexity, work.duration].some(Boolean) && <p className="text-xs text-muted-foreground">{[work.category, work.complexity, work.duration].filter(Boolean).join(" · ")}</p>}
                  {work.description && <p className="break-words text-sm">{work.description}</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {(error != null || data?.success === false) && (
        <p role="alert" className="rounded-md border border-destructive/25 bg-danger-surface px-3 py-2 text-sm text-destructive">
          {data?.error || "Your profile could not be saved. Check the details and try again."}
        </p>
      )}
      <div className="flex justify-end border-t py-4">
        <Button type="button" onClick={handleSubmit} disabled={loading} className="min-h-11 max-sm:w-full">{loading ? "Saving…" : "Confirm and save profile"}</Button>
      </div>
    </section>
  );
}
