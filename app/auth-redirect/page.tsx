import { redirectToDashboard } from "@/lib/auth-utils";

export const dynamic = "force-dynamic";

export default async function AuthRedirect() {
  await redirectToDashboard();
}
