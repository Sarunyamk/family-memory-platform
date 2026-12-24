import { describe, expect, it } from "vitest";
import type { FamilyTreeData, TreeMemberView, TreeRelationshipView } from "../types";
import {
  buildDefaultCollapsedBranchKeys,
  computeTreeFoldView,
  countHiddenByCollapsedBranches,
  countMembersAffectedByBranchToggle,
} from "./compute-tree-fold-view";
import { expandTreeFoldsForMember } from "./expand-tree-folds-for-member";

function member(memberId: string, x: number, y: number, generation: number): TreeMemberView {
  return {
    memberId,
    nickname: memberId,
    alias: null,
    birthYear: 2490,
    birthYearUnknown: false,
    deathYear: null,
    lifeStatus: "living",
    effectiveGeneration: generation,
    computedGeneration: generation,
    hasOverride: false,
    generationConflict: false,
    position: { x, y },
  };
}

const parentEdge = (id: string, parentId: string, childId: string): TreeRelationshipView => ({
  relationshipId: id,
  kind: "parent_child",
  fromMemberId: parentId,
  toMemberId: childId,
  subtype: "biological",
  roleLabel: null,
  startedYear: null,
  endedYear: null,
});

const partnerEdge = (id: string, a: string, b: string): TreeRelationshipView => ({
  relationshipId: id,
  kind: "partner",
  fromMemberId: a,
  toMemberId: b,
  subtype: "married",
  roleLabel: null,
  startedYear: null,
  endedYear: null,
});

const TREE: FamilyTreeData = {
  familyId: "family-fold",
  treeRevision: 2,
  context: {
    rootContext: "family",
    groupContext: null,
    groupName: null,
    rootState: "configured",
    rootMemberIds: ["grandpa", "grandma"],
  },
  summary: {
    activeMemberCount: 9,
    visibleMemberCount: 9,
    hiddenMemberCount: 0,
    relationshipCount: 10,
    generationCount: 3,
    layout: {
      width: 900,
      height: 900,
      cardWidth: 156,
      cardHeight: 204,
      columnGap: 30,
      rowGap: 88,
      padding: 48,
      rowCount: 3,
      columnCount: 4,
    },
  },
  members: [
    member("grandpa", 48, 48, 1),
    member("grandma", 234, 48, 1),
    member("father", 48, 340, 2),
    member("mother", 234, 340, 2),
    member("aunt", 450, 340, 2),
    member("aunt-partner", 636, 340, 2),
    member("uncle", 420, 340, 2),
    member("son", 48, 632, 3),
    member("daughter", 234, 632, 3),
  ],
  relationships: [
    partnerEdge("p-root", "grandpa", "grandma"),
    parentEdge("e1", "grandpa", "father"),
    parentEdge("e2", "grandma", "father"),
    parentEdge("e3", "grandpa", "aunt"),
    parentEdge("e4", "grandma", "aunt"),
    parentEdge("e5", "grandpa", "uncle"),
    partnerEdge("p-parents", "father", "mother"),
    partnerEdge("p-aunt", "aunt", "aunt-partner"),
    parentEdge("e6", "father", "son"),
    parentEdge("e7", "mother", "son"),
    parentEdge("e8", "father", "daughter"),
    parentEdge("e9", "mother", "daughter"),
  ],
};

describe("tree branch folding", () => {
  it("folds only deeper generations by default (root + direct children visible)", () => {
    const defaultKeys = buildDefaultCollapsedBranchKeys(TREE);
    expect(defaultKeys).toEqual(["father|mother"]);
    const view = computeTreeFoldView({ tree: TREE, collapsedKeys: defaultKeys });
    expect(view.visibleMembers.map((item) => item.memberId).sort()).toEqual(
      ["aunt", "aunt-partner", "father", "grandma", "grandpa", "mother", "uncle"].sort(),
    );
    expect(view.hiddenMemberCount).toBe(2);
    expect(view.branches.find((branch) => branch.key === "father|mother")).toMatchObject({
      collapsed: true,
      representativeParentId: "father",
      childMemberIds: ["son", "daughter"],
    });
    expect(
      view.visibleRelationships.some(
        (relationship) =>
          relationship.fromMemberId === "father" && relationship.toMemberId === "son",
      ),
    ).toBe(false);
  });

  it("hides descendants but keeps unrelated branches and partners visible", () => {
    const rootFolded = computeTreeFoldView({
      tree: TREE,
      collapsedKeys: ["grandma|grandpa"],
    });
    expect(rootFolded.visibleMembers.map((item) => item.memberId).sort()).toEqual(
      ["grandma", "grandpa", "uncle"].sort(),
    );
    expect(rootFolded.visibleMembers.some((item) => item.memberId === "aunt")).toBe(false);

    const parentFolded = computeTreeFoldView({
      tree: TREE,
      collapsedKeys: ["father|mother"],
    });
    expect(parentFolded.visibleMembers.some((item) => item.memberId === "aunt-partner")).toBe(true);
  });

  it("keeps a member visible as a partner of another open branch even when their parent branch is folded", () => {
    const crossTree: FamilyTreeData = {
      ...TREE,
      context: { ...TREE.context, rootMemberIds: ["root"] },
      members: [
        member("root", 48, 48, 1),
        member("branch-a", 48, 340, 2),
        member("branch-b", 234, 340, 2),
        member("cross-member", 450, 632, 3),
      ],
      relationships: [
        parentEdge("c1", "root", "branch-a"),
        parentEdge("c2", "root", "branch-b"),
        parentEdge("c3", "branch-a", "cross-member"),
        partnerEdge("c4", "branch-b", "cross-member"),
      ],
    };
    const view = computeTreeFoldView({ tree: crossTree, collapsedKeys: ["branch-a"] });
    expect(view.visibleMembers.map((item) => item.memberId)).toEqual([
      "root",
      "branch-a",
      "branch-b",
      "cross-member",
    ]);
    expect(
      view.visibleRelationships.some(
        (relationship) =>
          relationship.fromMemberId === "branch-a" && relationship.toMemberId === "cross-member",
      ),
    ).toBe(false);
    expect(
      view.visibleRelationships.some(
        (relationship) =>
          relationship.kind === "partner" &&
          relationship.fromMemberId === "branch-b" &&
          relationship.toMemberId === "cross-member",
      ),
    ).toBe(true);
  });

  it("counts toggled members, collapsed badges, and expands only required ancestors", () => {
    const defaultKeys = buildDefaultCollapsedBranchKeys(TREE);
    expect(
      countMembersAffectedByBranchToggle({
        tree: TREE,
        collapsedKeys: defaultKeys,
        branchKey: "father|mother",
        collapsed: true,
      }),
    ).toBe(2);
    expect(
      countMembersAffectedByBranchToggle({
        tree: TREE,
        collapsedKeys: defaultKeys,
        branchKey: "grandma|grandpa",
        collapsed: false,
      }),
    ).toBe(4);
    expect(countHiddenByCollapsedBranches({ tree: TREE, collapsedKeys: defaultKeys })).toEqual({
      father: 2,
    });

    expect(
      expandTreeFoldsForMember({
        tree: TREE,
        collapsedKeys: ["father|mother", "grandma|grandpa", "grandpa"],
        memberId: "daughter",
      }),
    ).toEqual(["grandpa"]);
    expect(
      expandTreeFoldsForMember({
        tree: TREE,
        collapsedKeys: defaultKeys,
        memberId: "uncle",
      }),
    ).toEqual(["father|mother"]);
  });
});
