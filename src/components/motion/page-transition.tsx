"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { MOTION_DURATIONS, MOTION_EASING } from "@/lib/constants/ui/motion";

export type PageTransitionProps = {
  children: ReactNode;
};

/**
 * Route-level fade used by `app/template.tsx`. Uses opacity only so fixed
 * app-shell elements (header, rail, bottom nav) keep their viewport
 * containing block. Reduced motion shows the final state immediately.
 */
export function PageTransition({ children }: PageTransitionProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      data-page-transition="true"
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{
        duration: reduceMotion ? 0 : MOTION_DURATIONS.page,
        ease: MOTION_EASING.out,
      }}
    >
      {children}
    </motion.div>
  );
}
