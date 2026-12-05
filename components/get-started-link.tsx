"use client";

import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useUserProfile } from "@/hooks/use-user-profile";

export function GetStartedLink({ children }: { children: React.ReactNode }) {
  const { userProfile } = useUserProfile();
  const role = userProfile?.role;
  const href = role === "WORKER" ? "/worker/dashboard" : role === "CUSTOMER" ? "/customer/dashboard" : "/onboarding";
  return <Button asChild><Link href={href}>{children}</Link></Button>;
}
