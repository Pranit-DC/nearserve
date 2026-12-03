"use client";

import Loading from "../loading";
import type { ReactNode } from "react";
import { WorkerNotificationPermission } from "@/components/worker/notification-permission";
import { WorkspaceShell } from "@/components/workspace-shell";
import { useAuth } from "@/contexts/AuthContext";

export const dynamic = "force-dynamic";

export default function WorkerLayout({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) return <Loading />;
  if (!user) {
    return (
      <div className="grid min-h-screen place-items-center bg-background p-4 text-muted-foreground" role="status">
        Please sign in to access the worker dashboard.
      </div>
    );
  }

  return (
    <WorkspaceShell role="worker">
      {children}
      <WorkerNotificationPermission />
    </WorkspaceShell>
  );
}
