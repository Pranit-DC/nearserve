import { useAuth } from "@/contexts/AuthContext";
import { useEffect, useState } from "react";

export interface UserProfile {
  id: string;
  name: string;
  role: "CUSTOMER" | "WORKER" | "UNASSIGNED";
  firebaseUid: string;
  email: string;
  phone: string;
  workerProfile?: any;
  customerProfile?: any;
}

const pending = new Map<string, Promise<UserProfile | null>>();

function loadProfile(uid: string) {
  const existing = pending.get(uid);
  if (existing) return existing;
  const request = fetch("/api/user/profile", { credentials: "include" }).then(async response => {
    if (response.status === 401) return null;
    if (!response.ok) throw new Error(`Profile lookup failed (${response.status})`);
    return await response.json() as UserProfile;
  }).finally(() => pending.delete(uid));
  pending.set(uid, request);
  return request;
}

export function useUserProfile() {
  const { user, loading: authLoading } = useAuth();
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    setUserProfile(null);
    setError(null);
    setLoading(authLoading || Boolean(user));
    if (!authLoading && user) {
      loadProfile(user.uid).then(profile => {
        if (current) setUserProfile(profile);
      }).catch((err: Error) => {
        if (current) setError(err.message);
      }).finally(() => {
        if (current) setLoading(false);
      });
    }
    return () => { current = false; };
  }, [user, authLoading]);

  return {
    userProfile,
    loading: loading || authLoading,
    error,
    isAuthenticated: !!user && !!userProfile,
  };
}
