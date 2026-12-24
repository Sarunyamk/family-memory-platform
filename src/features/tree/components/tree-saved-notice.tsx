"use client";

import { motion, useReducedMotion } from "motion/react";
import { MOTION_DURATIONS, MOTION_SPRINGS } from "@/lib/constants/ui/motion";

/** Animated success checkmark shown only after the server confirms the root. */
export function TreeSavedNotice({ message }: { message: string }) {
  const reduceMotion = useReducedMotion();
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-2 text-meta font-medium text-success"
    >
      <motion.svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-6 shrink-0"
        initial={reduceMotion ? false : { scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={reduceMotion ? { duration: 0 } : MOTION_SPRINGS.check}
      >
        <circle
          cx="12"
          cy="12"
          r="10"
          fill="var(--or-success-soft)"
          stroke="var(--or-success)"
          strokeWidth="1.6"
        />
        <motion.path
          d="M7 12.5l3.3 3.3L17 8.8"
          fill="none"
          stroke="var(--or-success)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={reduceMotion ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{
            duration: reduceMotion ? 0 : MOTION_DURATIONS.check,
            delay: reduceMotion ? 0 : 0.08,
          }}
        />
      </motion.svg>
      <span>{message}</span>
    </div>
  );
}
