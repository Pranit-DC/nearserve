import { CheckCircle2, ChevronDown, Circle, CircleDot } from "lucide-react";
import type { ReactNode } from "react";

// Adapted from Blocks.so onboarding-01 (MIT). Progress follows the form's validated step.
export function SetupChecklist({ steps, current }: {
  steps: readonly { id: number; title: string; description: string }[];
  current: number;
}) {
  return (
    <details className="rounded-lg border bg-card" open>
      <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 [&::-webkit-details-marker]:hidden">
        <span className="text-sm font-semibold">Setup checklist</span>
        <span className="flex items-center gap-2 text-xs text-muted-foreground">
          {current - 1} of {steps.length} complete <ChevronDown aria-hidden="true" size={15} />
        </span>
      </summary>
      <ol aria-label="Profile setup progress" className="divide-y border-t">
        {steps.map(({ id, title, description }) => {
          const active = id === current;
          const complete = id < current;
          const Icon = complete ? CheckCircle2 : active ? CircleDot : Circle;
          return (
            <li key={id} aria-current={active ? "step" : undefined} className={`flex items-start gap-2.5 px-4 py-2.5 text-sm ${active ? "bg-muted" : ""}`}>
              <Icon aria-hidden="true" size={17} className={complete ? "mt-0.5 text-success" : active ? "mt-0.5 text-primary" : "mt-0.5 text-muted-foreground"} />
              <div>
                <span className={active ? "font-semibold" : "font-medium"}>{title}</span>
                <span className="sr-only">, {complete ? "complete" : active ? "current step" : "upcoming"}</span>
                {active && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </details>
  );
}

// Adapted from Blocks.so form-layout-02 (MIT). Section labels sit to the left when space allows.
export function OnboardingFormSection({ title, description, children }: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-5 lg:grid-cols-[minmax(8rem,1fr)_minmax(0,3fr)] lg:gap-8">
      <header className="space-y-1">
        <h2 className="text-lg">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </header>
      <div className="min-w-0 space-y-6">{children}</div>
    </section>
  );
}
