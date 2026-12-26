import { describe, expect, it } from "vitest";
import type { FamilyTreeData, TreeMemberView } from "../types";
import {
  buildCollapseFoldMotion,
  buildExpandFoldMotion,
  collectMissingMembers,
  collectNewMembers,
} from "./build-tree-fold-motion";

function member(memberId: string, generation: number, x: number, y: number): TreeMemberView {
  return {
    memberId,
    nickname: memberId,
    alias: null,
    birthYear: null,
    birthYearUnknown: true,
    deathYear: null,
    lifeStatus: "unknown",
    effectiveGeneration: generation,
    computedGeneration: generation,
    hasOverride: false,
    generationConflict: false,
    position: { x, y },
  };
}

const parent = member("parent", 1, 48, 48);
const childA = member("child-a", 2, 48, 340);
const childB = member("child-b", 2, 234, 340);
const grandchild = member("grandchild", 3, 48, 632);

const tree: FamilyTreeData = {
  familyId: "family-1",
  treeRevision: 1,
  context: {
    rootContext: "family",
    groupContext: null,
    groupName: null,
    rootState: "configured",
    rootMemberIds: ["parent"],
  },
  summary: {
    activeMemberCount: 4,
    visibleMemberCount: 4,
    hiddenMemberCount: 0,
    relationshipCount: 3,
    generationCount: 3,
    layout: {
      width: 600,
      height: 900,
      cardWidth: 156,
      cardHeight: 204,
      columnGap: 30,
      rowGap: 88,
      padding: 48,
      rowCount: 3,
      columnCount: 2,
    },
  },
  members: [parent, childA, childB, grandchild],
  relationships: [
    {
      relationshipId: "r1",
      kind: "parent_child",
      fromMemberId: "parent",
      toMemberId: "child-a",
      subtype: "biological",
      roleLabel: null,
      startedYear: null,
      endedYear: null,
    },
    {
      relationshipId: "r2",
      kind: "parent_child",
      fromMemberId: "parent",
      toMemberId: "child-b",
      subtype: "biological",
      roleLabel: null,
      startedYear: null,
      endedYear: null,
    },
    {
      relationshipId: "r3",
      kind: "parent_child",
      fromMemberId: "child-a",
      toMemberId: "grandchild",
      subtype: "biological",
      roleLabel: null,
      startedYear: null,
      endedYear: null,
    },
  ],
};

describe("tree fold motion", () => {
  it("collapses hidden cards toward the branch anchor", () => {
    const hidden = collectMissingMembers({
      before: [parent, childA, grandchild],
      after: [parent],
    });
    expect(hidden.map((item) => item.memberId)).toEqual(["child-a", "grandchild"]);
    const motion = buildCollapseFoldMotion({
      nonce: 1,
      hiddenMembers: hidden,
      anchorPosition: parent.position,
    });
    expect(motion).toEqual({
      kind: "collapse",
      nonce: 1,
      targets: {
        "child-a": { x: 48, y: 48 },
        grandchild: { x: 48, y: 48 },
      },
    });
    expect(
      buildCollapseFoldMotion({ nonce: 2, hiddenMembers: [], anchorPosition: parent.position }),
    ).toBeNull();
  });

  it("starts expanded cards at the branch anchor with per-generation stagger", () => {
    const revealed = collectNewMembers({
      before: [parent],
      after: [parent, childA, childB, grandchild],
    });
    const motion = buildExpandFoldMotion({
      nonce: 3,
      tree,
      revealedMembers: revealed,
      visibleBeforeIds: new Set(["parent"]),
      anchorPosition: parent.position,
    });
    expect(motion).toEqual({
      kind: "expand",
      nonce: 3,
      starts: {
        "child-a": { x: 48, y: 48 },
        "child-b": { x: 48, y: 48 },
        grandchild: { x: 48, y: 48 },
      },
      delaysMs: { "child-a": 0, "child-b": 28, grandchild: 70 },
    });
  });

  it("uses the nearest previously visible parent for focus expansion", () => {
    const motion = buildExpandFoldMotion({
      nonce: 4,
      tree,
      revealedMembers: [childB, grandchild],
      visibleBeforeIds: new Set(["parent", "child-a"]),
    });
    expect(motion).toMatchObject({
      kind: "expand",
      starts: { "child-b": { x: 48, y: 48 }, grandchild: { x: 48, y: 340 } },
      delaysMs: { "child-b": 0, grandchild: 70 },
    });
  });
});
