"use client";

import Link from "next/link";
import { useUserProfile } from "@/hooks/use-user-profile";

export function GetStartedLink({ children }: { children: React.ReactNode }) {
  const { userProfile } = useUserProfile();
  const role = userProfile?.role;
  const href = role === "WORKER" ? "/worker/dashboard" : role === "CUSTOMER" ? "/customer/dashboard" : "/onboarding";
  return <Link className="site-button" href={href}>{children}</Link>;
}
