import { describe, expect, it } from "vitest";
import {
  areBloodRelatives,
  collectRelationshipWarnings,
  countBiologicalParents,
  wouldCreateParentCycle,
  type GraphRelationshipEdge,
} from "./invariants";
import { RELATIONSHIP_WARNINGS } from "@/domain/constants/relationships";

function edge(
  id: string,
  fromMemberId: string,
  toMemberId: string,
  subtype: GraphRelationshipEdge["subtype"] = "biological",
  kind: GraphRelationshipEdge["kind"] = "parent_child",
): GraphRelationshipEdge {
  return { id, kind, fromMemberId, toMemberId, subtype };
}

describe("relationship graph invariants", () => {
  it("detects parent-child cycles", () => {
    const edges = [edge("e1", "a", "b"), edge("e2", "b", "c")];
    expect(wouldCreateParentCycle({ edges, parentId: "c", childId: "a" })).toBe(true);
    expect(wouldCreateParentCycle({ edges, parentId: "a", childId: "c" })).toBe(false);
    expect(
      wouldCreateParentCycle({
        edges,
        parentId: "c",
        childId: "a",
        excludingRelationshipId: "e2",
      }),
    ).toBe(false);
  });

  it("detects blood relatives through biological ancestry and warns for partner links", () => {
    const edges = [
      edge("e1", "gp", "p1"),
      edge("e2", "gp", "p2"),
      edge("e3", "p1", "c1"),
      edge("e4", "x", "c2", "adoptive"),
    ];
    expect(areBloodRelatives(edges, "c1", "p2")).toBe(true);
    expect(areBloodRelatives(edges, "c1", "c2")).toBe(false);
    const warnings = collectRelationshipWarnings({
      edges,
      kind: "partner",
      fromMemberId: "c1",
      toMemberId: "p2",
      subtype: "partnered",
    });
    expect(warnings).toEqual([RELATIONSHIP_WARNINGS.partnerBloodRelative]);
  });

  it("warns when a child would get more than two biological parents", () => {
    const edges = [edge("e1", "p1", "c"), edge("e2", "p2", "c")];
    expect(countBiologicalParents(edges, "c")).toBe(2);
    expect(
      collectRelationshipWarnings({
        edges,
        kind: "parent_child",
        fromMemberId: "p3",
        toMemberId: "c",
        subtype: "biological",
      }),
    ).toEqual([RELATIONSHIP_WARNINGS.moreThanTwoBiologicalParents]);
    expect(
      collectRelationshipWarnings({
        edges,
        kind: "parent_child",
        fromMemberId: "p3",
        toMemberId: "c",
        subtype: "step",
      }),
    ).toEqual([]);
  });
});
