"use client";

/**
 * @author: @dorian_baffier
 * @description: Scroll Text
 * @version: 1.0.0
 * @date: 2025-06-26
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { cn } from "@/lib/utils";

interface ScrollTextProps {
    texts?: string[];
    className?: string;
}

export default function ScrollText({
    texts = ["Create Profile", "Get Booked", "Complete Work"],
    className,
}: ScrollTextProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const reduceMotion = useReducedMotion();
    const { scrollYProgress } = useScroll({
        target: containerRef,
        offset: ["start end", "end start"],
    });
    const y = useTransform(scrollYProgress, [0, 1], [80, -Math.max(0, texts.length * 88 - 240)]);

    return (
        <div
            ref={containerRef}
            className={cn("relative mx-auto h-[400px] w-full overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_20%,black_80%,transparent)]", className)}
        >
            <motion.div
                style={reduceMotion ? undefined : { y }}
                className="flex flex-col items-center gap-6 py-12"
            >
                {(reduceMotion ? texts.slice(0, 3) : texts).map(text => (
                    <div key={text} className="text-center text-4xl font-semibold leading-[4rem] tracking-tight text-gray-700 dark:text-gray-300 xl:text-5xl">
                        {text}
                    </div>
                ))}
            </motion.div>
        </div>
    );
}
