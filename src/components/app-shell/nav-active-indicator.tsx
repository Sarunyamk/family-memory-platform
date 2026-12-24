"use client";

import { motion, useReducedMotion } from "motion/react";
import { MOTION_SPRINGS } from "@/lib/constants/ui/motion";
import { joinClassNames } from "@/lib/styles/join-class-names";

export type NavActiveIndicatorProps = {
  layoutId: string;
  className?: string;
};

/** Shared-layout active pill that morphs between app-shell nav items. */
export function NavActiveIndicator({ layoutId, className }: NavActiveIndicatorProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.span
      aria-hidden="true"
      layoutId={layoutId}
      className={joinClassNames("pointer-events-none absolute inset-0 -z-10", className)}
      transition={reduceMotion ? { duration: 0 } : MOTION_SPRINGS.pill}
    />
  );
}
