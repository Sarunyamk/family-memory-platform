import type { CSSProperties } from "react";
import { MOTION_LEVELS, MOTION_MOODS } from "@/lib/constants/ui/motion";

const BLOOM_STAGGER_STEPS = 4;

function cssEaseName(ease: string): string {
  return ease.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

/**
 * CSS variable style for the Memories "Memory Bloom" card entrance. Uses the
 * reflective mood duration/easing and micro-level stagger so the bloom stays
 * soft and calm; the CSS itself disables the loop under reduced motion.
 */
export function buildMemoryBloomStyle(index: number): CSSProperties {
  const step = ((index % BLOOM_STAGGER_STEPS) + BLOOM_STAGGER_STEPS) % BLOOM_STAGGER_STEPS;
  return {
    "--memory-bloom-duration": `${MOTION_MOODS.reflective.seconds}s`,
    "--memory-bloom-ease": cssEaseName(MOTION_MOODS.reflective.ease),
    "--memory-bloom-delay": `${step * MOTION_LEVELS.micro.seconds}s`,
  } as CSSProperties;
}
