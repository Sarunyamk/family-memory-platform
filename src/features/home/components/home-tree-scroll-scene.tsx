"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { HOME_JOURNEY_CONTENT } from "../constants/home-journey-content";

const ROOT_PATHS = [
  "M120 190c-18 0-32 6-46 14",
  "M120 190c18 0 32 6 46 14",
  "M120 190c-4 6-6 10-8 14",
] as const;
const BRANCH_PATHS = [
  "M120 168c-18-12-34-26-48-46",
  "M120 160c22-14 40-32 56-56",
  "M120 136c-12-16-18-30-22-48",
  "M120 132c12-16 20-30 26-50",
  "M120 126c0-18 0-32-1-50",
] as const;
const LEAVES = [
  { cx: 71, cy: 119, r: 9, className: "fill-accent", delay: 0.42 },
  { cx: 96, cy: 86, r: 8, className: "fill-primary", delay: 0.5 },
  { cx: 119, cy: 72, r: 10, className: "fill-gold", delay: 0.46 },
  { cx: 149, cy: 101, r: 8.5, className: "fill-accent", delay: 0.56 },
  { cx: 178, cy: 103, r: 9, className: "fill-primary", delay: 0.6 },
] as const;

/** Scroll-linked tree scene: branches draw and leaves unfurl as it passes. */
export function HomeTreeScrollScene() {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const grow = useTransform(scrollYProgress, [0.08, 0.72], [0.12, 1]);
  const leafScale = useTransform(scrollYProgress, [0.34, 0.72], [0.45, 1]);

  return (
    <article ref={ref} className="home-journey-scene">
      <div className="flex flex-col gap-2">
        <p className="text-meta font-medium text-primary">{HOME_JOURNEY_CONTENT.tree.eyebrow}</p>
        <h3 className="font-serif text-h2 font-semibold text-foreground">
          {HOME_JOURNEY_CONTENT.tree.title}
        </h3>
        <p className="text-body text-ink-2">{HOME_JOURNEY_CONTENT.tree.description}</p>
        <p className="text-meta text-muted">{HOME_JOURNEY_CONTENT.tree.hint}</p>
      </div>
      <div className="home-journey-stage" aria-hidden="true">
        <svg viewBox="0 0 240 220" className="h-full w-full overflow-visible">
          <ellipse cx="120" cy="198" rx="74" ry="10" className="fill-primary/10" />
          {ROOT_PATHS.map((d) => (
            <motion.path
              key={d}
              d={d}
              className="stroke-gold-decor"
              strokeWidth="5"
              strokeLinecap="round"
              fill="none"
              style={reduceMotion ? undefined : { pathLength: grow }}
            />
          ))}
          <motion.path
            d="M120 192c-2-24 2-44 0-66"
            className="stroke-primary"
            strokeWidth="8"
            strokeLinecap="round"
            fill="none"
            style={reduceMotion ? undefined : { pathLength: grow }}
          />
          {BRANCH_PATHS.map((d) => (
            <motion.path
              key={d}
              d={d}
              className="stroke-primary"
              strokeWidth="5.5"
              strokeLinecap="round"
              fill="none"
              style={reduceMotion ? undefined : { pathLength: grow }}
            />
          ))}
          {LEAVES.map((leaf) => (
            <motion.circle
              key={`${leaf.cx}-${leaf.cy}`}
              cx={leaf.cx}
              cy={leaf.cy}
              r={leaf.r}
              className={leaf.className}
              style={
                reduceMotion
                  ? { transformBox: "fill-box", transformOrigin: "center" }
                  : {
                      scale: leafScale,
                      transformBox: "fill-box",
                      transformOrigin: "center",
                    }
              }
            />
          ))}
          <circle cx="120" cy="127" r="4.5" className="fill-gold-pale" />
          <circle cx="120" cy="127" r="2.4" className="fill-gold-decor" />
        </svg>
      </div>
    </article>
  );
}
