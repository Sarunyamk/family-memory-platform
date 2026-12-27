"use client";

import { motion, useReducedMotion } from "motion/react";
import { MOTION_MOODS } from "@/lib/constants/ui/motion";
import { joinClassNames } from "@/lib/styles/join-class-names";

export type VerifiedNoticeProps = {
  message: string;
  className?: string;
};

/**
 * Shared success notice with a drawn checkmark. Use only after the server has
 * confirmed the action; reduced motion keeps the checkmark visible and static.
 */
export function VerifiedNotice({ message, className }: VerifiedNoticeProps) {
  const reduceMotion = useReducedMotion();
  return (
    <div
      role="status"
      aria-live="polite"
      className={joinClassNames(
        "our-notice-reveal flex items-center gap-2 text-meta font-medium text-success",
        className,
      )}
    >
      <motion.svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-6 shrink-0"
        initial={reduceMotion ? false : { scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={
          reduceMotion
            ? { duration: 0 }
            : { duration: MOTION_MOODS.playful.seconds, ease: MOTION_MOODS.playful.ease }
        }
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
            duration: reduceMotion ? 0 : MOTION_MOODS.playful.seconds,
            delay: reduceMotion ? 0 : 0.08,
            ease: MOTION_MOODS.playful.ease,
          }}
        />
      </motion.svg>
      <span className="min-w-0">{message}</span>
    </div>
  );
}
