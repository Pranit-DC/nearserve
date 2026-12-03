"use client";

import { Suspense } from "react";
import { SignInForm } from "./signin-form";

export default function SignInPage() {
  return (
    <Suspense fallback={<SignInPageFallback />}>
      <SignInForm />
    </Suspense>
  );
}

function SignInPageFallback() {
  return (
    <div className="w-full animate-pulse">
      <div className="w-full border-none bg-card rounded-2xl p-8">
        <div className="h-10 bg-muted rounded mb-4"></div>
        <div className="h-6 bg-muted rounded mb-8 w-3/4"></div>
        <div className="space-y-4">
          <div className="h-10 bg-muted rounded"></div>
          <div className="h-10 bg-muted rounded"></div>
          <div className="h-10 bg-muted rounded"></div>
        </div>
      </div>
    </div>
  );
}
