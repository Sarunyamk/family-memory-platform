"use client";

import { useAmbientActive } from "@/components/motion/use-ambient-active";

/** Small drifting leaves around the Family Tree canvas; pauses offscreen/hidden. */
export function TreeAmbientLeaves() {
  const { ref, active } = useAmbientActive<HTMLDivElement>();

  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-ambient-paused={active ? "false" : "true"}
      className="tree-ambient-leaves"
    >
      {Array.from({ length: 6 }, (_, index) => (
        <span key={index} className={`tree-ambient-leaf tree-ambient-leaf--${index + 1}`} />
      ))}
    </div>
  );
}
