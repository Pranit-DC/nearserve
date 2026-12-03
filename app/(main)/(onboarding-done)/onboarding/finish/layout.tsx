import { checkOnboardingAccess } from "@/lib/auth-utils";
import React from "react";

// Force dynamic rendering for this route group
export const dynamic = "force-dynamic";

const FinishLayout = async ({ children }: { children: React.ReactNode }) => {
  // Allow users with roles to access the finish page
  await checkOnboardingAccess(true);

  return (
    <div className="workspace-onboarding">
      <div className="site-width">{children}</div>
    </div>
  );
};

export default FinishLayout;
