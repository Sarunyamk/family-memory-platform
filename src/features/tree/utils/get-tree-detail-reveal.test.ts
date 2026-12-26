import { describe, expect, it } from "vitest";
import { getTreeDetailReveal, getTreeDetailShiftPx } from "./get-tree-detail-reveal";

describe("getTreeDetailReveal", () => {
  it("clamps reveal to 0 below 0.55 zoom and 1 at 0.85+ zoom", () => {
    expect(getTreeDetailReveal(0.3)).toBe(0);
    expect(getTreeDetailReveal(0.55)).toBe(0);
    expect(getTreeDetailReveal(0.85)).toBe(1);
    expect(getTreeDetailReveal(1.6)).toBe(1);
    expect(getTreeDetailReveal(Number.NaN)).toBe(1);
  });

  it("interpolates continuously between thresholds and settles the shift", () => {
    expect(getTreeDetailReveal(0.7)).toBeCloseTo(0.5);
    expect(getTreeDetailShiftPx(0.3)).toBe(4);
    expect(getTreeDetailShiftPx(0.7)).toBe(2);
    expect(getTreeDetailShiftPx(1)).toBe(0);
  });
});
