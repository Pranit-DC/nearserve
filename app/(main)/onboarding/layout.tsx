import { checkOnboardingAccess } from "@/lib/auth-utils";
import React from "react";

// Force dynamic rendering for this route group
export const dynamic = "force-dynamic";

const OnBoardingLayout = async ({
  children,
}: {
  children: React.ReactNode;
}) => {
  // Ensure only users without a role can access onboarding
  await checkOnboardingAccess();
  return (
    <div className="workspace-onboarding">
      <div className="site-width">{children}</div>
    </div>
  );
};

export default OnBoardingLayout;
