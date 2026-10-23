import { type VariantProps } from "class-variance-authority";
import { ReactNode } from "react";
import Link from "next/link";

import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

import { Button, buttonVariants } from "@/components/ui/button";
import Glow from "@/components/ui/glow";
import { Section } from "@/components/ui/section";

interface CTAButtonProps {
  href: string;
  text: string;
  variant?: VariantProps<typeof buttonVariants>["variant"];
  icon?: ReactNode;
  iconRight?: ReactNode;
}

interface CTAProps {
  title?: string | ReactNode;
  subtitle?: ReactNode;
  buttons?: CTAButtonProps[] | false;
  className?: string;
}

export default function CTA({
  title = "Start building",
  subtitle,
  buttons = [
    {
      href: siteConfig.getStartedUrl,
      text: "Get Started",
      variant: "default",
    },
  ],
  className,
}: CTAProps) {
  return (
    <Section
      className={cn(
        "group relative overflow-hidden bg-white dark:bg-[#0B0F14]",
        className
      )}
    >
      <div className="max-w-6xl relative z-10 mx-auto flex flex-col items-center gap-6 text-center sm:gap-8 px-6">
        {typeof title === "string" ? (
          <h2 className="max-w-[640px] text-3xl leading-tight font-semibold sm:text-5xl sm:leading-tight text-gray-900 dark:text-white">
            {title}
          </h2>
        ) : (
          <div className="w-full">{title}</div>
        )}
        {subtitle && <div className="w-full">{subtitle}</div>}
        {buttons !== false && buttons.length > 0 && (
          <div className="flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
            {buttons.map((button, index) => (
              <Button
                key={index}
                variant={button.variant || "default"}
                size="lg"
                asChild
                className={cn(
                  "min-h-12 min-w-[180px] rounded-xl transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-offset-2",
                  button.variant === "default"
                    ? "bg-blue-600 text-white shadow-sm hover:bg-blue-700 focus-visible:ring-blue-400 dark:bg-blue-600 dark:hover:bg-blue-700"
                    : "bg-white dark:bg-gray-800 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-900 shadow-sm focus-visible:ring-blue-400"
                )}
              >
                <Link href={button.href} className="flex items-center gap-3 px-6 py-3">
                  {button.icon}
                  <span className="font-semibold">{button.text}</span>
                  {button.iconRight}
                </Link>
              </Button>
            ))}
          </div>
        )}
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 translate-y-16 opacity-30">
        <Glow variant="bottom" />
      </div>
    </Section>
  );
}
