"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { MOTION_EASING, MOTION_LEVELS } from "@/lib/constants/ui/motion";
import { joinClassNames } from "@/lib/styles/join-class-names";

export type ScrollRevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
};

/** Scroll-triggered reveal with reduced-motion static fallback. */
export function ScrollReveal({ children, className, delay = 0 }: ScrollRevealProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      data-scroll-reveal="true"
      className={joinClassNames(className)}
      initial={reduceMotion ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        duration: reduceMotion ? 0 : MOTION_LEVELS.signature.seconds,
        delay: reduceMotion ? 0 : delay,
        ease: MOTION_EASING.out,
      }}
    >
      {children}
    </motion.div>
  );
}
