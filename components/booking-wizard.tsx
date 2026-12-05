import { Button } from "@/components/ui/button";
import { Check, ChevronRight } from "lucide-react";
import type { ComponentType, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Step = {
  id: string;
  title: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
  content: ReactNode;
};

// Adapted from Blocks.so dialog-11 (MIT). The parent owns validation and booking state.
export function BookingWizard({ steps, activeStep, completed, onStepChange, error }: {
  steps: Step[];
  activeStep: string;
  completed: ReadonlySet<string>;
  onStepChange: (step: string) => void;
  error: string | null;
}) {
  const active = steps.findIndex((step) => step.id === activeStep);
  const current = steps[active];
  if (!current) return null;

  return (
    <div className="grid min-h-0 md:grid-cols-[12rem_minmax(0,1fr)]">
      <nav aria-label="Booking steps" className="border-b bg-muted/40 p-3 md:border-r md:border-b-0 md:p-4">
        <p className="mb-1 px-1 text-xs text-muted-foreground md:hidden">Step {active + 1} of {steps.length}</p>
        <ol className="grid grid-cols-4 gap-1 md:grid-cols-1">
          {steps.map(({ id, title, icon: Icon }, index) => (
            <li key={id} aria-current={id === activeStep ? "step" : undefined}>
              <Button variant="ghost"
                type="button"
                disabled={index > active && !steps.slice(0, index).every((step) => completed.has(step.id))}
                onClick={() => onStepChange(id)}
                className={cn("flex min-h-11 w-full flex-col items-center justify-center gap-1 rounded-md px-1 py-1.5 text-center text-[0.68rem] text-muted-foreground hover:bg-muted disabled:opacity-50 md:flex-row md:justify-start md:gap-2 md:px-2 md:text-left md:text-sm", id === activeStep && "bg-accent font-semibold text-accent-foreground")}
              >
                {completed.has(id) && id !== activeStep ? <Check aria-hidden="true" className="size-4 shrink-0 text-success" /> : <Icon className="size-4 shrink-0" />}
                <span>{title}</span>
                {id === activeStep && <ChevronRight aria-hidden="true" className="ml-auto hidden size-3.5 md:block" />}
              </Button>
            </li>
          ))}
        </ol>
      </nav>
      <section className="min-w-0 space-y-4 p-4 sm:p-6" aria-labelledby="booking-step-heading">
        <div>
          <h3 id="booking-step-heading" className="text-base">{current.title}</h3>
          <p className="mt-1 text-xs text-muted-foreground">{current.description}</p>
        </div>
        {error && <p role="alert" className="rounded-md border border-destructive/25 bg-danger-surface px-3 py-2 text-sm text-destructive">{error}</p>}
        {current.content}
      </section>
    </div>
  );
}
