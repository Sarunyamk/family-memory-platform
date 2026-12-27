"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useAmbientActive } from "@/components/motion/use-ambient-active";

/**
 * Reading-only ambient atmosphere for published/archived Memory story pages:
 * slow drifting leaves/dots in a fixed background layer, scroll-linked
 * parallax on two depth groups, and a subtle top reading-progress line.
 * Decorative only (aria-hidden, pointer-events none); reduced motion keeps
 * static positions, drops the parallax/progress, and disables CSS drift.
 */
export function MemoryStoryAmbientScroll() {
  const reduceMotion = useReducedMotion();
  const { ref, active } = useAmbientActive<HTMLDivElement>();
  const { scrollYProgress } = useScroll();
  const farY = useTransform(scrollYProgress, [0, 1], [0, -64]);
  const nearY = useTransform(scrollYProgress, [0, 1], [0, 92]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-memory-story-ambient="true"
      data-ambient-paused={active ? "false" : "true"}
      className="our-story-ambient"
    >
      <motion.span
        data-story-progress="true"
        className="our-story-progress"
        style={reduceMotion ? undefined : { scaleX: scrollYProgress }}
      />
      <motion.div
        className="our-story-ambient-layer"
        data-story-ambient-layer="far"
        style={reduceMotion ? undefined : { y: farY }}
      >
        <span className="our-story-mote our-story-mote--one" />
        <span className="our-story-mote our-story-mote--two" />
        <span className="our-story-mote our-story-mote--gold-one" />
      </motion.div>
      <motion.div
        className="our-story-ambient-layer"
        data-story-ambient-layer="near"
        style={reduceMotion ? undefined : { y: nearY }}
      >
        <span className="our-story-mote our-story-mote--three" />
        <span className="our-story-mote our-story-mote--four" />
        <span className="our-story-mote our-story-mote--gold-two" />
      </motion.div>
    </div>
  );
}
