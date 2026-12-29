import { TREE_LIVING } from "../constants/tree-living";
import type { TreeLivingLeafBurst, TreeLivingLeafFallItem } from "../types";
import { treeLivingUnit } from "./tree-living-random";

/** Builds a deterministic small burst of falling leaves around a tap point. */
export function buildTreeLeafBurst(params: {
  id: string;
  x: number;
  y: number;
  count?: number;
}): TreeLivingLeafBurst {
  const count = params.count ?? TREE_LIVING.leafFallCount;
  const items: TreeLivingLeafFallItem[] = Array.from({ length: count }, (_, index) => {
    const seed = `${params.id}:${index}`;
    const spreadX = (treeLivingUnit(seed, 1) - 0.5) * 150;
    const liftY = (treeLivingUnit(seed, 2) - 0.5) * 34;
    const toneRoll = treeLivingUnit(seed, 7);
    const tone: TreeLivingLeafFallItem["tone"] =
      toneRoll < 0.42 ? 0 : toneRoll < 0.72 ? 1 : toneRoll < 0.9 ? 2 : 3;
    return {
      id: `${params.id}:${index}`,
      startX: Math.round(params.x + spreadX),
      startY: Math.round(params.y - 26 + liftY),
      driftX: Math.round((treeLivingUnit(seed, 3) - 0.5) * 150),
      driftY: Math.round(90 + treeLivingUnit(seed, 4) * 150),
      spin: Math.round((treeLivingUnit(seed, 5) - 0.5) * 460),
      delayMs: Math.round(treeLivingUnit(seed, 6) * 220),
      durationMs: Math.round(1000 + treeLivingUnit(seed, 8) * 460),
      scale: Math.round((0.8 + treeLivingUnit(seed, 9) * 0.55) * 100) / 100,
      tone,
    };
  });
  return { id: params.id, x: params.x, y: params.y, items };
}
