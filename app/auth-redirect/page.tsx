"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";

export default function AuthRedirect() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const isLoaded = !loading;
  useEffect(() => {
    async function handleRedirect() {
      if (!isLoaded) return;

      console.log("🔄 Auth redirect - User loaded:", isLoaded, "User:", user?.uid);

      if (!user) {
        console.log("❌ No user, redirecting to sign-in");
        router.push("/sign-in");
        return;
      }

      try {
        console.log("📡 Fetching user profile...");
        // Call the API to check user role and get redirect URL
        const response = await fetch("/api/user/check-profile");
        const data = await response.json();

        console.log("📨 API response:", data);

        router.push(data.redirectUrl || "/");
      } catch (error) {
        console.error("❌ Error during redirect:", error);
        router.push("/");
      }
    }

    handleRedirect();
  }, [user, isLoaded, router]);

  return (
    <div className="site-width py-16">
      <p role="status">Opening your account…</p>
    </div>
  );
}
