"use client";

import { useAmbientActive } from "./use-ambient-active";

/**
 * Subtle site-wide ambient layer: slow organic shapes, drifting leaves, and a
 * gently varying sunlight glow. Pauses when the tab is hidden and is disabled
 * by CSS under reduced motion.
 */
export function AmbientBackdrop() {
  const { ref, active } = useAmbientActive<HTMLDivElement>();

  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-ambient-paused={active ? "false" : "true"}
      className="ambient-backdrop"
    >
      <span className="ambient-sunlight" />
      <span className="ambient-blob ambient-blob--one" />
      <span className="ambient-blob ambient-blob--two" />
      <span className="ambient-blob ambient-blob--three" />
      <span className="ambient-leaf ambient-leaf--one" />
      <span className="ambient-leaf ambient-leaf--two" />
      <span className="ambient-leaf ambient-leaf--three" />
      <span className="ambient-leaf ambient-leaf--four" />
    </div>
  );
}
