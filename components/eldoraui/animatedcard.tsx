"use client";
import { ArrowUpRightIcon } from "lucide-react";
import { useRef, type ReactNode, type PointerEvent } from "react";
import { cn } from "@/lib/utils";

export const MainMenusGradientCard = ({
  title,
  description,
  withArrow = false,
  circleSize = 400,
  className,
  children,
}: {
  title: string;
  description: string;
  withArrow?: boolean;
  circleSize?: number;
  children?: ReactNode;
  className?: string;
}) => {
  const parentRef = useRef<HTMLDivElement>(null);
  const moveGlow = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || !parentRef.current) return;
    const bounds = parentRef.current.getBoundingClientRect();
    parentRef.current.style.setProperty("--glow-x", `${event.clientX - bounds.left}px`);
    parentRef.current.style.setProperty("--glow-y", `${event.clientY - bounds.top}px`);
  };

  return (
    <div
      className="group relative h-full overflow-hidden rounded-[20px] border border-gray-200 bg-gray-50 p-2 dark:border-white/10 dark:bg-white/5"
      onPointerMove={moveGlow}
      ref={parentRef}
    >
      {withArrow && (
        <ArrowUpRightIcon className="absolute right-2 top-2 z-10 size-5 translate-y-4 text-neutral-700 opacity-0 transition-all group-hover:translate-y-0 group-hover:opacity-100 dark:text-neutral-300 " />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute hidden -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0 transition-opacity duration-300 group-hover:opacity-70 motion-reduce:transition-none sm:block"
        style={{
          maskImage: `radial-gradient(${circleSize / 2}px circle at center, white, transparent)`,
          width: circleSize,
          height: circleSize,
          left: "var(--glow-x, 50%)",
          top: "var(--glow-y, 50%)",
          background: "linear-gradient(135deg, #3BC4F2, #7A69F9, #F26378, #F5833F)",
        }}
      />
      <div className="absolute inset-px rounded-[19px] bg-neutral-100/80 dark:bg-neutral-900/80" />
      {children && (
        <div
          className={cn(
            "grid relative h-32 place-content-center overflow-hidden rounded-[14px] bg-white/80 px-4 text-center text-blue-600 dark:bg-black/30 dark:text-blue-400 sm:h-36",
            className,
          )}
        >
          {children}
        </div>
      )}
      <div className="relative px-3 pb-4 pt-5 sm:px-4">
        <h3 className="text-lg font-semibold leading-snug tracking-tight text-neutral-900 dark:text-neutral-100">
          {title}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
          {description}
        </p>
      </div>
    </div>
  );
};
