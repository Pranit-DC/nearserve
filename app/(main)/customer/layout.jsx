import { CustomerNotificationPermission } from "@/components/customer/notification-permission";
import { WorkspaceShell } from "@/components/workspace-shell";

export const dynamic = "force-dynamic";

export default function CustomerLayout({ children }) {
  return (
    <WorkspaceShell role="customer">
      {children}
      <CustomerNotificationPermission />
    </WorkspaceShell>
  );
}
