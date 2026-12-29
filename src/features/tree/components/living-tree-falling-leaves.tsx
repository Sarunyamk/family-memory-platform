"use client";

import type { CSSProperties } from "react";
import type { TreeLivingLeafBurst } from "../types";

export type LivingTreeFallingLeavesProps = {
  bursts: readonly TreeLivingLeafBurst[];
};

/** Short-lived falling leaves spawned by tapping the Living Tree backdrop. */
export function LivingTreeFallingLeaves({ bursts }: LivingTreeFallingLeavesProps) {
  return (
    <div className="our-living-fall-layer" aria-hidden="true">
      {bursts.flatMap((burst) =>
        burst.items.map((item) => (
          <span
            key={item.id}
            className={`our-living-fall-leaf our-living-fall-leaf--tone-${item.tone}`}
            style={
              {
                "--fall-start-x": `${item.startX}px`,
                "--fall-start-y": `${item.startY}px`,
                "--fall-drift-x": `${item.driftX}px`,
                "--fall-drift-y": `${item.driftY}px`,
                "--fall-spin": `${item.spin}deg`,
                "--fall-delay": `${item.delayMs}ms`,
                "--fall-duration": `${item.durationMs}ms`,
                "--fall-scale": item.scale,
              } as CSSProperties
            }
          />
        )),
      )}
    </div>
  );
}
