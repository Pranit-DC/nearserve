import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, Search } from "lucide-react";
import { Button } from "@/components/ui/button";

const roles = [
  {
    title: "Customer",
    description: "Find local workers, request a booking, and track the job through checkout.",
    href: "/onboarding/customer-details",
    action: "Continue as a customer",
    icon: Search,
  },
  {
    title: "Worker",
    description: "List your skills and rates, manage job requests, and track earnings.",
    href: "/onboarding/worker-details",
    action: "Continue as a worker",
    icon: BriefcaseBusiness,
  },
];

export default function OnboardingPage() {
  return (
    <section className="onboarding-intro max-w-3xl">
      <header className="mb-6 space-y-2">
        <h1 className="text-3xl sm:text-4xl">How will you use NearServe?</h1>
        <p className="text-sm text-muted-foreground">Choose a role to set up your profile.</p>
      </header>
      <div className="grid gap-3 sm:grid-cols-2">
        {roles.map(({ title, description, href, action, icon: Icon }) => (
          <section className="flex min-w-0 flex-col rounded-lg border bg-card p-4 sm:p-5" key={href}>
            <span className="grid size-9 place-items-center rounded-md border bg-muted"><Icon aria-hidden="true" size={17} /></span>
            <h2 className="mt-3 text-lg">{title}</h2>
            <p className="mb-4 mt-1 flex-1 text-sm text-muted-foreground">{description}</p>
            <Button asChild variant="outline" className="min-h-11 w-full justify-between">
              <Link href={href}>{action}<ArrowRight aria-hidden="true" /></Link>
            </Button>
          </section>
        ))}
      </div>
    </section>
  );
}
