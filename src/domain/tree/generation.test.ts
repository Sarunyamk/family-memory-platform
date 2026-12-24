import { describe, expect, it } from "vitest";
import { computeGenerationStates } from "./generation";

describe("tree generation computation", () => {
  it("computes root=1 and child=max(parent generation)+1", () => {
    const result = computeGenerationStates({
      memberIds: ["p1", "p2", "c1", "g1"],
      parentEdges: [
        { parentId: "p1", childId: "c1" },
        { parentId: "p2", childId: "c1" },
        { parentId: "c1", childId: "g1" },
      ],
      partnerEdges: [],
      overrides: new Map(),
    });
    expect(result.get("p1")?.effectiveGeneration).toBe(1);
    expect(result.get("p2")?.effectiveGeneration).toBe(1);
    expect(result.get("c1")?.effectiveGeneration).toBe(2);
    expect(result.get("g1")?.effectiveGeneration).toBe(3);
    expect(result.get("g1")?.computedGeneration).toBe(3);
  });

  it("shares generation with a partner only when the member has no parents", () => {
    const result = computeGenerationStates({
      memberIds: ["a", "b", "c"],
      parentEdges: [{ parentId: "c", childId: "b" }],
      partnerEdges: [{ memberAId: "a", memberBId: "b" }],
      overrides: new Map(),
    });
    expect(result.get("b")?.effectiveGeneration).toBe(2);
    expect(result.get("a")?.effectiveGeneration).toBe(2);

    const bothHaveParents = computeGenerationStates({
      memberIds: ["a", "b", "pa", "pb"],
      parentEdges: [
        { parentId: "pa", childId: "a" },
        { parentId: "pb", childId: "b" },
        { parentId: "a", childId: "pb" },
      ],
      partnerEdges: [{ memberAId: "a", memberBId: "b" }],
      overrides: new Map(),
    });
    expect(bothHaveParents.get("a")?.effectiveGeneration).toBe(2);
    expect(bothHaveParents.get("b")?.effectiveGeneration).toBe(4);
  });

  it("keeps overrides, surfaces conflict, and recomputes descendants from effective values", () => {
    const noConflict = computeGenerationStates({
      memberIds: ["p", "c"],
      parentEdges: [{ parentId: "p", childId: "c" }],
      partnerEdges: [],
      overrides: new Map([["p", 5]]),
    });
    expect(noConflict.get("p")).toMatchObject({
      effectiveGeneration: 5,
      computedGeneration: 1,
      hasOverride: true,
      conflict: true,
    });
    expect(noConflict.get("c")).toMatchObject({
      effectiveGeneration: 6,
      computedGeneration: 6,
      hasOverride: false,
      conflict: false,
    });

    const childOverride = computeGenerationStates({
      memberIds: ["p", "c", "g"],
      parentEdges: [
        { parentId: "p", childId: "c" },
        { parentId: "c", childId: "g" },
      ],
      partnerEdges: [],
      overrides: new Map([
        ["p", 5],
        ["c", 2],
      ]),
    });
    expect(childOverride.get("c")).toMatchObject({
      effectiveGeneration: 2,
      computedGeneration: 6,
      hasOverride: true,
      conflict: true,
    });
    expect(childOverride.get("g")?.effectiveGeneration).toBe(3);
  });
});
