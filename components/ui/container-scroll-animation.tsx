"use client";

import { useRef, type ReactNode } from "react";
import { useScroll, useTransform, motion, useReducedMotion } from "framer-motion";

export const ContainerScroll = ({
  titleComponent,
  children,
  videoSrc,
  poster,
  autoplay = false,
  muted = false,
  loop = false,
}: {
  titleComponent: ReactNode;
  children: ReactNode;
  videoSrc?: string;
  poster?: string;
  showOnline?: boolean;
  autoplay?: boolean;
  muted?: boolean;
  loop?: boolean;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: containerRef, offset: ["start end", "center center"] });
  const rotate = useTransform(scrollYProgress, [0, 1], [6, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.98, 1]);

  return (
    <div ref={containerRef} className="relative mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-20">
      <div className="relative space-y-8 sm:space-y-12" style={{ perspective: "1200px" }}>
        <div className="relative z-10 text-center">{titleComponent}</div>
        <motion.div
          style={reduceMotion ? undefined : { rotateX: rotate, scale }}
          className="relative mx-auto aspect-video w-full overflow-hidden rounded-2xl border border-gray-300 bg-gray-900 p-1.5 shadow-xl dark:border-white/15 sm:rounded-3xl sm:p-2.5"
        >
          <div className="h-full overflow-hidden rounded-xl bg-black sm:rounded-2xl">
            {videoSrc ? (
              <video
                controls
                poster={poster}
                preload="none"
                playsInline
                className="h-full w-full object-contain"
                autoPlay={autoplay && !reduceMotion}
                muted={muted}
                loop={loop && !reduceMotion}
                aria-label="NearServe product walkthrough"
              >
                <source src={videoSrc} type="video/mp4" />
                <a href={videoSrc}>Open the NearServe walkthrough video</a>
              </video>
            ) : children}
          </div>
        </motion.div>
        <p className="text-center text-xs leading-relaxed text-gray-500 dark:text-gray-400 sm:text-sm">Product walkthrough · Play, pause or expand the video using the controls.</p>
      </div>
    </div>
  );
};
