import { describe, expect, it } from "vitest";
import {
  allocateLivingLeafCounts,
  createLivingLeaf,
  cubicPath,
  cubicPoint,
  defaultLeafTs,
  partnerLeafTs,
  type TreeLivingCurve,
} from "./tree-living-geometry";

const CURVE: TreeLivingCurve = {
  p0: { x: 0, y: 0 },
  p1: { x: 10, y: 20 },
  p2: { x: 30, y: 20 },
  p3: { x: 40, y: 0 },
};

describe("tree living geometry", () => {
  it("samples and formats cubic curves deterministically", () => {
    expect(cubicPoint(CURVE, 0)).toEqual({ x: 0, y: 0 });
    expect(cubicPoint(CURVE, 1)).toEqual({ x: 40, y: 0 });
    expect(cubicPoint(CURVE, 0.5)).toEqual({ x: 20, y: 15 });
    expect(cubicPath(CURVE)).toBe("M 0 0 C 10 20 30 20 40 0");
  });

  it("spreads leaves away from the partner heart and caps large-tree budgets", () => {
    expect(defaultLeafTs(1)).toEqual([0.56]);
    expect(partnerLeafTs(2)).toEqual([0.16, 0.84]);
    expect(partnerLeafTs(0)).toEqual([]);

    const longCurve: TreeLivingCurve = {
      p0: { x: 0, y: 0 },
      p1: { x: 0, y: 300 },
      p2: { x: 0, y: 600 },
      p3: { x: 0, y: 900 },
    };
    const branches = Array.from({ length: 320 }, (_, index) => ({
      id: `branch-${index}`,
      curve: longCurve,
      minLeaves: index % 3 === 0 ? 2 : 1,
    }));
    const allocation = allocateLivingLeafCounts({ branches, memberCount: 320 });
    const total = [...allocation.values()].reduce((sum, count) => sum + count, 0);
    expect(total).toBeLessThanOrEqual(600);
    expect(total).toBeGreaterThan(0);
    expect(allocation.get("branch-0")).toBeGreaterThanOrEqual(1);
  });

  it("creates deterministic leaves with increasing branch-relative delays", () => {
    const leaf = createLivingLeaf({
      branchId: "branch-a",
      curve: CURVE,
      index: 0,
      t: 0.5,
      branchDelayMs: 400,
      branchDurationMs: 600,
    });
    expect(leaf).toMatchObject({
      id: "branch-a:leaf:0",
      branchId: "branch-a",
      x: 20,
      y: 15,
      delayMs: 700,
    });
    expect(leaf.swayDurationMs).toBeGreaterThanOrEqual(3400);
    expect(leaf.tone).toBeGreaterThanOrEqual(0);
    expect(leaf.tone).toBeLessThanOrEqual(3);
    expect(
      createLivingLeaf({
        branchId: "branch-a",
        curve: CURVE,
        index: 0,
        t: 0.5,
        branchDelayMs: 400,
        branchDurationMs: 600,
      }),
    ).toEqual(leaf);
  });
});
