"use client";

import { type VariantProps } from "class-variance-authority";
import { ArrowRightIcon, Check } from "lucide-react";
import { type ReactNode } from "react";
import { useReducedMotion } from "framer-motion";
import Link from "next/link";
import { cn } from "@/lib/utils";
import Github from "@/components/logos/github";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import Glow from "@/components/ui/glow";
import { Mockup, MockupFrame } from "@/components/ui/mockup";
import Screenshot from "@/components/ui/screenshot";
import { Section } from "@/components/ui/section";

interface HeroButtonProps {
  href: string;
  text: string;
  variant?: VariantProps<typeof buttonVariants>["variant"];
  icon?: ReactNode;
  iconRight?: ReactNode;
}

interface HeroProps {
  title?: string;
  description?: string;
  mockups?: [ReactNode, ReactNode, ReactNode] | false;
  badge?: ReactNode | false;
  buttons?: HeroButtonProps[] | false;
  className?: string;
}

function HoverableMockups({ mockups }: { mockups: [ReactNode, ReactNode, ReactNode] }) {
  const reduceMotion = useReducedMotion();
  return (
    <div className="relative mx-auto w-full max-w-5xl pb-6 pt-4 sm:pb-10" aria-label="A preview of the NearServe dashboards">
      <div aria-hidden="true" className="pointer-events-none"><Glow variant="above" /></div>
      <div className="group relative mx-auto aspect-[1.25] w-full sm:aspect-[1.55] lg:aspect-[1.8]">
        {mockups.map((mockup, index) => (
          <div
            key={index}
            className={cn(
              "absolute w-[84%] transition-transform duration-500 ease-out motion-reduce:transition-none",
              index === 0 && "left-0 top-0 -rotate-6 opacity-70 sm:-rotate-9",
              index === 1 && "left-[7%] top-[10%] -rotate-3 opacity-90",
              index === 2 && "left-[14%] top-[20%] z-10 rotate-2",
              !reduceMotion && index === 0 && "sm:group-hover:-translate-x-3",
              !reduceMotion && index === 2 && "sm:group-hover:translate-x-3"
            )}
          >
            <MockupFrame size="small" className="rounded-xl border border-border/60 p-1 shadow-xl sm:rounded-2xl sm:p-1.5">
              <Mockup type="responsive" className="aspect-[1248/765] w-full rounded-lg bg-background sm:rounded-xl">
                {mockup}
              </Mockup>
            </MockupFrame>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function PremiumHero({
  title = "Find skilled workers near you, instantly",
  description = "Book local services with confidence. Or showcase your skills, connect with nearby customers, and manage your work in one place.",
  mockups = [
    <Screenshot key="worker" srcLight="/mockup_1.png" srcDark="/mockup_1_dark.png" alt="Worker dashboard with bookings and earnings" width={1248} height={765} className="w-full" />,
    <Screenshot key="customer" srcLight="/mockup_2.png" srcDark="/mockup_2_dark.png" alt="Customer dashboard with service bookings" width={1248} height={765} className="w-full" />,
    <Screenshot key="search" srcLight="/mockup_3.png" srcDark="/mockup_3_dark.png" alt="Search for nearby skilled workers" width={1248} height={765} className="w-full" />,
  ],
  badge = (
    <Badge variant="outline" className="gap-2 rounded-full border-blue-200/80 bg-blue-50/70 px-3 py-1.5 font-medium dark:border-blue-400/20 dark:bg-blue-400/10">
      <span className="size-1.5 rounded-full bg-blue-600 dark:bg-blue-400" aria-hidden="true" />
      Local skills. Real opportunities.
    </Badge>
  ),
  buttons = [
    { href: "/onboarding", text: "Get started", variant: "default", iconRight: <ArrowRightIcon className="size-4" aria-hidden="true" /> },
    { href: "#platform-demo", text: "See it in action", variant: "outline" },
  ],
  className,
}: HeroProps) {
  return (
    <Section className={cn("relative overflow-hidden pb-0 pt-28 sm:pb-0 sm:pt-36 md:pb-0 md:pt-40", className)}>
      <div className="relative mx-auto flex max-w-6xl flex-col gap-12 px-5 sm:gap-16 sm:px-8">
        <div className="relative z-10 max-w-3xl space-y-6 text-left">
          {badge !== false && badge}
          <h1
            className="text-balance text-[clamp(2.25rem,5.2vw,4.25rem)] font-bold leading-[1.08] tracking-[-0.045em] text-gray-950 dark:text-white"
          >
            {title}
          </h1>
          <p className="max-w-xl text-pretty text-base leading-relaxed text-gray-600 dark:text-gray-300 sm:text-lg">
            {description}
          </p>
          {buttons !== false && buttons.length > 0 && (
            <div className="flex flex-col gap-3 pt-1 min-[400px]:flex-row">
              {buttons.map(button => (
                <Button key={button.href} variant={button.variant || "default"} size="lg" asChild className={cn("min-h-12 rounded-xl px-6 text-sm font-semibold", button.variant === "default" && "bg-blue-600 text-white shadow-sm hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-700")}>
                  <Link href={button.href}>{button.icon}{button.text}{button.iconRight}</Link>
                </Button>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-xs text-gray-600 dark:text-gray-300 sm:text-sm">
            <span className="inline-flex items-center gap-1.5"><Check className="size-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />For customers and workers</span>
            <span className="inline-flex items-center gap-1.5"><Check className="size-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />No subscription fees</span>
            <a href="https://github.com/Pranit-DC/nearserve" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center gap-1.5 underline-offset-4 hover:underline focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-4"><Github className="size-3.5" />View source<span className="sr-only"> on GitHub (opens in a new tab)</span></a>
          </div>
        </div>
        {mockups !== false && (
          <div>
            <HoverableMockups mockups={mockups} />
          </div>
        )}
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white to-transparent dark:from-[#0B0F14]" />
    </Section>
  );
}
