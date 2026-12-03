import type { ReactNode } from "react";
import { WorkspaceShell } from "@/components/workspace-shell";

export const dynamic = "force-dynamic";

export default function WorkerDirectoryLayout({ children }: { children: ReactNode }) {
  return <WorkspaceShell role="customer">{children}</WorkspaceShell>;
}
