import { TREE_LIVING } from "../constants/tree-living";
import type { TreeLivingLeaf } from "../types";
import { treeLivingUnit } from "./tree-living-random";

export type TreeLivingCurve = {
  p0: TreeLivingPoint;
  p1: TreeLivingPoint;
  p2: TreeLivingPoint;
  p3: TreeLivingPoint;
};

export type TreeLivingPoint = {
  x: number;
  y: number;
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function formatCoord(value: number): string {
  return String(Math.round(value * 100) / 100);
}

export function cubicPoint(curve: TreeLivingCurve, t: number): TreeLivingPoint {
  const inverse = 1 - t;
  const a = inverse * inverse * inverse;
  const b = 3 * inverse * inverse * t;
  const c = 3 * inverse * t * t;
  const d = t * t * t;
  return {
    x: a * curve.p0.x + b * curve.p1.x + c * curve.p2.x + d * curve.p3.x,
    y: a * curve.p0.y + b * curve.p1.y + c * curve.p2.y + d * curve.p3.y,
  };
}

export function cubicTangentAngleDegrees(curve: TreeLivingCurve, t: number): number {
  const inverse = 1 - t;
  const dx =
    3 * inverse * inverse * (curve.p1.x - curve.p0.x) +
    6 * inverse * t * (curve.p2.x - curve.p1.x) +
    3 * t * t * (curve.p3.x - curve.p2.x);
  const dy =
    3 * inverse * inverse * (curve.p1.y - curve.p0.y) +
    6 * inverse * t * (curve.p2.y - curve.p1.y) +
    3 * t * t * (curve.p3.y - curve.p2.y);
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

export function cubicPath(curve: TreeLivingCurve): string {
  return `M ${formatCoord(curve.p0.x)} ${formatCoord(curve.p0.y)} C ${formatCoord(curve.p1.x)} ${formatCoord(curve.p1.y)} ${formatCoord(curve.p2.x)} ${formatCoord(curve.p2.y)} ${formatCoord(curve.p3.x)} ${formatCoord(curve.p3.y)}`;
}

export function curveLength(curve: TreeLivingCurve): number {
  let length = 0;
  let previous = curve.p0;
  for (let index = 1; index <= 12; index += 1) {
    const point = cubicPoint(curve, index / 12);
    length += Math.hypot(point.x - previous.x, point.y - previous.y);
    previous = point;
  }
  return length;
}

export type TreeLivingBranchCurve = {
  id: string;
  curve: TreeLivingCurve;
  minLeaves?: number;
};

/**
 * Distributes the deterministic leaf budget across all relationship branches:
 * longer branches receive more leaves, with a per-branch minimum when budget
 * allows (partner branches ask for two leaves so one stays near each card).
 */
export function allocateLivingLeafCounts(params: {
  branches: readonly TreeLivingBranchCurve[];
  memberCount: number;
}): Map<string, number> {
  const { branches, memberCount } = params;
  const leafSpacing =
    memberCount > 300
      ? TREE_LIVING.leafSpacingLarge
      : memberCount > 120
        ? TREE_LIVING.leafSpacingMedium
        : TREE_LIVING.leafSpacingRich;
  const leafBudget =
    memberCount > 300
      ? TREE_LIVING.leafBudgetLarge
      : memberCount > 120
        ? TREE_LIVING.leafBudgetMedium
        : TREE_LIVING.leafBudgetMax;
  const ranked = branches
    .map((branch, index) => ({
      id: branch.id,
      length: curveLength(branch.curve),
      minLeaves: branch.minLeaves ?? 1,
      index,
    }))
    .sort((first, second) => second.length - first.length || first.index - second.index);
  const counts = new Map<string, number>();
  let remainingBudget = leafBudget;
  for (const record of ranked) {
    if (remainingBudget <= 0) break;
    const desired = Math.max(record.minLeaves, Math.round(record.length / leafSpacing));
    const allocated = Math.min(remainingBudget, desired);
    counts.set(record.id, allocated);
    remainingBudget -= allocated;
  }
  return counts;
}

export function createLivingLeaf(params: {
  branchId: string;
  curve: TreeLivingCurve;
  index: number;
  t: number;
  branchDelayMs: number;
  branchDurationMs: number;
}): TreeLivingLeaf {
  const { branchId, curve, index, t, branchDelayMs, branchDurationMs } = params;
  const clampedT = clamp(t, 0.08, 0.94);
  const point = cubicPoint(curve, clampedT);
  const tangent = cubicTangentAngleDegrees(curve, clampedT);
  const id = `${branchId}:leaf:${index}`;
  const side = index % 2 === 0 ? 1 : -1;
  const angle = tangent + side * (52 + (treeLivingUnit(id, 3) - 0.5) * 22);
  const scale = 0.76 + treeLivingUnit(id, 4) * 0.34;
  const toneRoll = treeLivingUnit(id, 6);
  const tone: TreeLivingLeaf["tone"] =
    toneRoll < 0.42 ? 0 : toneRoll < 0.72 ? 1 : toneRoll < 0.9 ? 2 : 3;
  return {
    id,
    branchId,
    x: Math.round(point.x * 100) / 100,
    y: Math.round(point.y * 100) / 100,
    angle: Math.round(angle * 10) / 10,
    scale: Math.round(scale * 100) / 100,
    tone,
    delayMs: Math.round(branchDelayMs + branchDurationMs * clampedT),
    swayDelayMs: Math.round(treeLivingUnit(id, 8) * 3200),
    swayDurationMs: Math.round(3400 + treeLivingUnit(id, 9) * 2200),
  };
}

/** Leaf sample positions along a branch: spread along the curve, skipping nowhere by default. */
export function defaultLeafTs(count: number): number[] {
  if (count === 1) return [0.56];
  return Array.from({ length: count }, (_, index) => 0.17 + (index / (count - 1)) * 0.76);
}

/**
 * Partner branches put leaves near both cards and keep the middle clear for
 * the heart badge; extra leaves (large gaps / larger trees) fill the sides.
 */
export function partnerLeafTs(count: number): number[] {
  if (count <= 2) return [0.16, 0.84].slice(0, count);
  const sides = [0.16, 0.84, 0.29, 0.71, 0.4, 0.6];
  return sides.slice(0, count);
}
