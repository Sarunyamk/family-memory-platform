import { describe, expect, it } from "vitest";
import {
  appendChildToOrderTail,
  buildParentSetKey,
  buildParentSetKeysByChild,
  collectChildrenByParentSetKey,
  computeEffectiveChildOrder,
  parseParentSetKey,
  pruneChildFromOrder,
} from "./sibling-order";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const C = "33333333-3333-4333-8333-333333333333";

describe("sibling order helpers", () => {
  it("builds and parses canonical parent-set keys", () => {
    const key = buildParentSetKey([B, A]);
    expect(key).toBe(`ps_${A}_${B}`);
    expect(parseParentSetKey(key)).toEqual([A, B]);
    expect(parseParentSetKey(`ps_${B}_${A}`)).toBeNull();
    expect(parseParentSetKey("bad")).toBeNull();
  });

  it("filters removed children, preserves relative order, and appends new children last", () => {
    const createdAt = new Map([
      [A, new Date("2026-01-01T00:00:00Z")],
      [B, new Date("2026-01-02T00:00:00Z")],
      [C, new Date("2026-01-03T00:00:00Z")],
    ]);
    const current = [A, B, C].map((id) => ({
      memberId: id,
      createdAt: createdAt.get(id) ?? new Date(0),
    }));
    expect(computeEffectiveChildOrder({ storedOrder: [C, B], currentChildren: current })).toEqual([
      C,
      B,
      A,
    ]);
    expect(appendChildToOrderTail([C, A, B], B)).toEqual([C, A, B]);
    expect(appendChildToOrderTail([C, B, A], B)).toEqual([C, A, B]);
    expect(pruneChildFromOrder([C, A, B], A)).toEqual([C, B]);
  });

  it("groups children by exact parent set", () => {
    const edges = [
      { parentId: A, childId: C },
      { parentId: B, childId: C },
    ];
    expect(buildParentSetKeysByChild(edges).get(C)).toBe(`ps_${A}_${B}`);
    const groups = collectChildrenByParentSetKey(edges);
    expect([...(groups.get(`ps_${A}_${B}`) ?? [])]).toEqual([C]);
  });
});
