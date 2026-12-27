import { describe, expect, it } from "vitest";
import type { TreeEdgeSnapshot, TreeFlowEdge, TreeRelationshipEdgeData } from "../types";
import {
  applyTreeEdgeArrivalDraw,
  computeTreeEdgeArrivalMotion,
  computeTreeFoldEdgeGrowthEdgeIds,
} from "./tree-edge-arrival";

function nextEdge(
  id: string,
  relationshipIds: string[],
  segments: TreeRelationshipEdgeData["segments"],
  tone: TreeRelationshipEdgeData["tone"] = "parent",
): TreeFlowEdge {
  return {
    id,
    source: "from",
    target: "to",
    type: "relationship",
    data: { tone, segments, relationshipIds },
  };
}

function previousEdge(
  id: string,
  relationshipIds: string[],
  segments: TreeEdgeSnapshot["segments"],
  tone: TreeEdgeSnapshot["tone"] = "parent",
): TreeEdgeSnapshot {
  return { id, tone, segments, relationshipIds };
}

const intent = (
  addedRelationshipIds: string[],
  removedRelationshipIds: string[] = [],
): { treeRevision: number; addedRelationshipIds: string[]; removedRelationshipIds: string[] } => ({
  treeRevision: 5,
  addedRelationshipIds,
  removedRelationshipIds,
});

describe("tree edge arrival motion", () => {
  it("draws only edges tied to added relationship ids and does not replay unrelated edges", () => {
    const previousEdges = [
      previousEdge(
        "rel-existing",
        ["rel-existing"],
        [{ path: "M 0 0 H 10", dash: "10 5" }],
        "partner",
      ),
      previousEdge("parent-branch:child", ["rel-existing-parent"], [{ path: "M 10 0 V 20" }]),
      previousEdge(
        "parent-stem:a|b",
        ["rel-a", "rel-b"],
        [{ path: "M 5 0 V 10 M 0 10 H 10" }],
        "trunk",
      ),
    ];
    const nextEdges = [
      nextEdge("rel-existing", ["rel-existing"], [{ path: "M 0 0 H 10", dash: "10 5" }], "partner"),
      nextEdge("rel-new", ["rel-new"], [{ path: "M 10 0 H 30", dash: "10 5" }], "partner"),
      nextEdge("parent-branch:child", ["rel-existing-parent"], [{ path: "M 10 0 V 20" }]),
      nextEdge(
        "parent-stem:a|b",
        ["rel-a", "rel-b", "rel-new"],
        [{ path: "M 15 0 V 12 M 0 12 H 20" }],
        "trunk",
      ),
    ];
    const motion = computeTreeEdgeArrivalMotion({
      previousEdges,
      nextEdges,
      intent: intent(["rel-new"]),
    });
    expect(motion.drawEdgeIds).toEqual(["rel-new", "parent-stem:a|b"]);
    expect(motion.fadeEdges).toEqual([previousEdges[2]]);
  });

  it("fades removed relationship edges and draws changed replacements", () => {
    const previousEdges = [
      previousEdge(
        "rel-removed",
        ["rel-removed"],
        [{ path: "M 200 150 H 234", dash: "10 5" }],
        "partner",
      ),
      previousEdge("parent-branch:child", ["rel-removed"], [{ path: "M 219 150 V 336" }]),
      previousEdge("other-branch", ["rel-other"], [{ path: "M 0 0 V 20" }]),
    ];
    const nextEdges = [
      nextEdge("parent-branch:child", ["rel-remaining"], [{ path: "M 126 150 V 336" }]),
      nextEdge("other-branch", ["rel-other"], [{ path: "M 0 0 V 20" }]),
    ];
    const motion = computeTreeEdgeArrivalMotion({
      previousEdges,
      nextEdges,
      intent: intent([], ["rel-removed"]),
    });
    expect(motion.drawEdgeIds).toEqual(["parent-branch:child"]);
    expect(motion.fadeEdges.map((edge) => edge.id)).toEqual(["rel-removed", "parent-branch:child"]);
  });

  it("returns no motion without an intent, affected ids, or matching edges", () => {
    const nextEdges = [nextEdge("parent-branch:child", ["rel-other"], [{ path: "M 0 0 V 20" }])];
    expect(computeTreeEdgeArrivalMotion({ previousEdges: [], nextEdges, intent: null })).toEqual({
      drawEdgeIds: [],
      fadeEdges: [],
    });
    expect(
      computeTreeEdgeArrivalMotion({
        previousEdges: [],
        nextEdges,
        intent: intent(["rel-missing"], ["rel-missing-too"]),
      }),
    ).toEqual({ drawEdgeIds: [], fadeEdges: [] });
  });

  it("marks only arrived edges with transient draw motion without mutating the model", () => {
    const edges = [
      nextEdge("rel-new", ["rel-new"], [{ path: "M 0 0 H 10" }], "partner"),
      nextEdge("other", ["rel-other"], [{ path: "M 0 0 V 20" }]),
    ];
    expect(applyTreeEdgeArrivalDraw(edges, [])).toBe(edges);
    const displayEdges = applyTreeEdgeArrivalDraw(edges, ["rel-new"]);
    expect(displayEdges).not.toBe(edges);
    expect(displayEdges[0]?.data?.motion).toBe("draw");
    expect(displayEdges[1]?.data?.motion).toBeUndefined();
    expect(edges[0]?.data?.motion).toBeUndefined();
  });

  it("grows only edges that appear or change geometry when a branch expands", () => {
    const previousEdges = [
      previousEdge("parent-branch:a", ["rel-a"], [{ path: "M 0 0 V 20" }]),
      previousEdge(
        "parent-stem:a|b",
        ["rel-a", "rel-b"],
        [{ path: "M 5 0 V 10 M 0 10 H 10" }],
        "trunk",
      ),
    ];
    const nextEdges = [
      nextEdge("parent-branch:a", ["rel-a"], [{ path: "M 0 0 V 20" }]),
      nextEdge(
        "parent-stem:a|b",
        ["rel-a", "rel-b"],
        [{ path: "M 5 0 V 10 M 0 10 H 30" }],
        "trunk",
      ),
      nextEdge("parent-branch:new", ["rel-new"], [{ path: "M 20 10 V 40" }]),
    ];
    expect(computeTreeFoldEdgeGrowthEdgeIds({ previousEdges, nextEdges })).toEqual([
      "parent-stem:a|b",
      "parent-branch:new",
    ]);
    expect(
      computeTreeFoldEdgeGrowthEdgeIds({
        previousEdges,
        nextEdges: previousEdges
          .slice(0, 1)
          .map((edge) => nextEdge(edge.id, edge.relationshipIds, edge.segments, edge.tone)),
      }),
    ).toEqual([]);
  });
});
