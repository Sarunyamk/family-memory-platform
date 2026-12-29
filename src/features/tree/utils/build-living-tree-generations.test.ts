import { describe, expect, it } from "vitest";
import type { FamilyTreeData, TreeMemberView } from "../types";
import { buildLivingTreeGenerations } from "./build-living-tree-generations";

function member(
  memberId: string,
  position: { x: number; y: number },
  generation: number,
): TreeMemberView {
  return {
    memberId,
    nickname: memberId,
    alias: null,
    birthYear: 2480,
    birthYearUnknown: false,
    deathYear: null,
    lifeStatus: "living",
    effectiveGeneration: generation,
    computedGeneration: generation,
    hasOverride: false,
    generationConflict: false,
    position,
  };
}

describe("buildLivingTreeGenerations", () => {
  it("computes deterministic generation guide rows with labels and bounds", () => {
    const tree: FamilyTreeData = {
      familyId: "family-1",
      treeRevision: 1,
      context: {
        rootContext: "family",
        groupContext: null,
        groupName: null,
        rootState: "configured",
        rootMemberIds: ["root-a", "root-b"],
      },
      summary: {
        activeMemberCount: 4,
        visibleMemberCount: 4,
        hiddenMemberCount: 0,
        relationshipCount: 2,
        generationCount: 2,
        layout: {
          width: 700,
          height: 600,
          cardWidth: 156,
          cardHeight: 204,
          columnGap: 56,
          rowGap: 104,
          padding: 48,
          rowCount: 2,
          columnCount: 2,
        },
      },
      members: [
        member("root-a", { x: 48, y: 48 }, 1),
        member("root-b", { x: 260, y: 48 }, 1),
        member("child-a", { x: 48, y: 356 }, 2),
        member("child-b", { x: 260, y: 356 }, 2),
      ],
      relationships: [],
    };
    const model = buildLivingTreeGenerations(tree);
    expect(model.width).toBe(700);
    expect(model.height).toBe(600);
    expect(model.generations.map((row) => row.numberLabel)).toEqual(["01", "02"]);
    expect(model.generations.map((row) => row.label)).toEqual(["รุ่นที่ 1", "รุ่นที่ 2"]);
    expect(model.generations.map((row) => row.count)).toEqual([2, 2]);
    expect(model.generations.map((row) => row.minY)).toEqual([48, 356]);
    expect(model.generations.map((row) => row.maxY)).toEqual([252, 560]);
    expect(model.generations[1]?.rowIndex).toBe(1);
    expect(buildLivingTreeGenerations(tree)).toEqual(model);
  });
});
