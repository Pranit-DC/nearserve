"use client";

import type { ComponentProps } from "react";
import { Slot } from "@radix-ui/react-slot";
import { motion, useReducedMotion } from "motion/react";
import { Button as BaseButton, buttonStyles, type ButtonProps } from "@/components/motion/button/base";
import { SPRING_PRESS } from "@/lib/ease";
import { cn } from "@/lib/utils";

const MotionSlot = motion.create(Slot);

type Props = ComponentProps<"button"> & {
  asChild?: boolean;
  variant?: ButtonProps["variant"] | "default" | "destructive" | "link";
  size?: ButtonProps["size"] | "default";
};

export function Button({ asChild, variant = "default", size = "default", className, ...props }: Props) {
  const reduced = useReducedMotion();
  const baseSize = size === "default" ? "md" : size;
  const baseVariant = variant === "default" || variant === "destructive" ? "primary" : variant === "link" ? "ghost" : variant;
  const classes = cn(
    variant === "destructive" && "bg-destructive text-white hover:bg-destructive/90",
    variant === "link" && "text-primary underline-offset-4 hover:underline",
    className,
  );

  if (asChild) {
    return <MotionSlot whileTap={reduced ? undefined : { scale: 0.97 }} transition={SPRING_PRESS}
      {...props as ComponentProps<typeof MotionSlot>} data-slot="button"
      className={cn(buttonStyles(baseVariant, baseSize), classes)} />;
  }
  return <BaseButton {...props as ButtonProps} data-slot="button" ripple
    variant={baseVariant} size={baseSize} className={classes} />;
}
