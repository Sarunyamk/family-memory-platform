import type { CSSProperties } from "react";

const FAN_MAX_HALF_SPREAD = 104;
const FAN_MAX_STEP = 60;
const FAN_MAX_ROTATION = 16;
const FAN_EDGE_DROP = 14;
const FAN_PULL_LIFT = 24;

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * CSS variable style for one card in the Memories scene fan spread. Cards are
 * positioned from the centre outward with a clamped horizontal spread and
 * rotation; the selected card pulls out toward the viewer at the top z-index.
 */
export function buildSceneFanStyle(index: number, count: number, selected: boolean): CSSProperties {
  const safeCount = Math.max(1, count);
  const safeIndex = Math.min(Math.max(0, index), safeCount - 1);
  const centerOffset = safeIndex - (safeCount - 1) / 2;
  const maxHalfSpan = (safeCount - 1) / 2;
  const normalized = maxHalfSpan === 0 ? 0 : centerOffset / maxHalfSpan;
  const step =
    safeCount <= 1 ? 0 : Math.min(FAN_MAX_STEP, (FAN_MAX_HALF_SPREAD * 2) / (safeCount - 1));
  const x = round(centerOffset * step);
  const rotation = round(normalized * FAN_MAX_ROTATION);
  const y = round(Math.abs(normalized) * FAN_EDGE_DROP);
  const base = "translate(-50%, -50%)";
  const transform = selected
    ? `${base} translate(0px, ${-FAN_PULL_LIFT}px) rotate(0deg) scale(1.08)`
    : `${base} translate(${x}px, ${y}px) rotate(${rotation}deg)`;
  const z = selected ? safeCount + 1 : safeIndex + 1;

  return {
    "--scene-fan-transform": transform,
    "--scene-fan-z": String(z),
    "--scene-fan-rotation": `${rotation}deg`,
  } as CSSProperties;
}
