"use client";

import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { CheckCircle } from "lucide-react";
import Link from "next/link";
import { getCurrentUser } from "@/app/api/actions/onboarding";

export default function FinishPage() {
  const [userRole, setUserRole] = useState<"CUSTOMER" | "WORKER" | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    getCurrentUser()
      .then((user) => {
        if (user?.role === "CUSTOMER" || user?.role === "WORKER") {
          setUserRole(user.role);
        }
      })
      .catch((error) => console.error("Error fetching user:", error))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) {
    return <p role="status" className="text-muted-foreground">Loading profile…</p>;
  }

  if (!userRole) {
    return <p role="status" className="text-muted-foreground">We couldn’t load your profile.</p>;
  }

  const isWorker = userRole === "WORKER";
  return (
    <section className="finish-profile mx-auto max-w-xl rounded-lg border bg-card p-4 sm:p-6">
      <h1 className="text-3xl">Your profile is ready</h1>
      <p className="text-muted-foreground">You’re set up as a {isWorker ? "worker" : "customer"}.</p>
      <ul>
        {(isWorker
          ? ["Skills and experience", "Rates", "Service areas", "Profile visibility"]
          : ["Address", "Account settings", "Ready to book"]
        ).map((item) => (
          <li key={item}>
            <span>{item}</span>
            <span className="inline-flex items-center gap-2 text-success">
              <CheckCircle size={16} aria-hidden="true" /> Complete
            </span>
          </li>
        ))}
      </ul>
      <p>
        {isWorker
          ? "Open your dashboard to update your profile, rates, or availability."
          : "Open your dashboard to find workers, request bookings, and track jobs."}
      </p>
      <Button asChild><Link href={isWorker ? "/worker/dashboard" : "/customer/dashboard"}>
        Go to dashboard
      </Link></Button>
    </section>
  );
}
