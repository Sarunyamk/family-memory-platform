"use client";

import { motion, useReducedMotion } from "motion/react";
import { MOTION_EASING, MOTION_LEVELS, MOTION_MOODS } from "@/lib/constants/ui/motion";
import { joinClassNames } from "@/lib/styles/join-class-names";

export type BranchingRootsLogoProps = {
  sizeClassName?: string;
  className?: string;
};

const TRUNK_PATH = "M80 136 C78 116 82 98 80 76";
const BRANCH_PATHS = [
  { d: "M80 102 C68 94 58 84 48 70", delay: 0.26 },
  { d: "M80 98 C94 90 106 80 116 64", delay: 0.34 },
  { d: "M80 84 C72 72 66 62 62 50", delay: 0.44 },
  { d: "M80 80 C88 70 96 60 102 46", delay: 0.5 },
  { d: "M80 76 C79 64 80 52 80 40", delay: 0.56 },
] as const;
const ROOT_PATHS = [
  { d: "M80 136 C68 136 58 142 48 150", delay: 0.52 },
  { d: "M80 136 C92 136 102 142 112 150", delay: 0.6 },
  { d: "M80 136 C77 142 76 146 75 152", delay: 0.68 },
] as const;

/**
 * Original decorative brand illustration: roots settle, then trunk and
 * branches draw outward with leaves unfurling. Reduced motion renders the
 * final tree immediately without drawing or leaf pop animations.
 */
export function BranchingRootsLogo({
  sizeClassName = "size-20",
  className,
}: BranchingRootsLogoProps) {
  const reduceMotion = useReducedMotion();
  const draw = (delay: number, duration: number = MOTION_LEVELS.signature.seconds) => ({
    pathLength: 1,
    opacity: 1,
    transition: {
      pathLength: {
        duration: reduceMotion ? 0 : duration,
        delay: reduceMotion ? 0 : delay,
        ease: MOTION_EASING.out,
      },
      opacity: {
        duration: reduceMotion ? 0 : MOTION_LEVELS.micro.seconds,
        delay: reduceMotion ? 0 : delay,
      },
    },
  });
  const drawInitial = (line = false) =>
    reduceMotion ? false : { pathLength: 0, opacity: line ? 0.15 : 0 };

  return (
    <span
      aria-hidden="true"
      className={joinClassNames("inline-grid shrink-0 place-items-center", className)}
    >
      <svg
        viewBox="0 0 160 160"
        className={joinClassNames("overflow-visible", sizeClassName)}
        fill="none"
      >
        <circle cx="80" cy="80" r="72" className="fill-gold-pale/70" />
        <circle
          cx="80"
          cy="80"
          r="72"
          className="stroke-gold-soft/80"
          strokeWidth="1.5"
          strokeDasharray="3 6"
        />
        <ellipse cx="80" cy="146" rx="45" ry="6" className="fill-primary/10" />
        {ROOT_PATHS.map((path) => (
          <motion.path
            key={path.d}
            d={path.d}
            className="stroke-gold-decor"
            strokeWidth="4.5"
            strokeLinecap="round"
            initial={drawInitial()}
            animate={draw(path.delay)}
          />
        ))}
        <motion.path
          d={TRUNK_PATH}
          className="stroke-primary"
          strokeWidth="6.5"
          strokeLinecap="round"
          initial={drawInitial()}
          animate={draw(0.12)}
        />
        {BRANCH_PATHS.map((branch) => (
          <motion.path
            key={branch.d}
            d={branch.d}
            className="stroke-primary"
            strokeWidth="4.5"
            strokeLinecap="round"
            initial={drawInitial()}
            animate={draw(branch.delay)}
          />
        ))}
        {[
          { cx: 47, cy: 68, r: 8, className: "fill-accent", delay: 0.6 },
          { cx: 61, cy: 48, r: 7, className: "fill-primary", delay: 0.68 },
          { cx: 80, cy: 36, r: 8.5, className: "fill-gold", delay: 0.62 },
          { cx: 103, cy: 44, r: 7.5, className: "fill-accent", delay: 0.72 },
          { cx: 117, cy: 62, r: 8.5, className: "fill-primary", delay: 0.76 },
        ].map((leaf) => (
          <motion.circle
            key={`${leaf.cx}-${leaf.cy}`}
            cx={leaf.cx}
            cy={leaf.cy}
            r={leaf.r}
            className={leaf.className}
            style={{ transformBox: "fill-box", transformOrigin: "center" }}
            initial={reduceMotion ? false : { scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={
              reduceMotion
                ? { duration: 0 }
                : {
                    duration: MOTION_MOODS.playful.seconds,
                    delay: leaf.delay,
                    ease: MOTION_MOODS.playful.ease,
                  }
            }
          />
        ))}
        <circle cx="80" cy="76" r="4" className="fill-gold-pale" />
        <circle cx="80" cy="76" r="2.2" className="fill-gold-decor" />
      </svg>
    </span>
  );
}
