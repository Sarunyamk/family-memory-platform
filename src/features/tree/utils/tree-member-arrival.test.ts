import { afterEach, describe, expect, it, vi } from "vitest";
import type { FamilyTreeData, TreeMemberView } from "../types";
import {
  TREE_DEAL_BRANCH_LEAD_MS,
  TREE_DEAL_GENERATION_STAGGER_MS,
  TREE_DEAL_SIBLING_STAGGER_MS,
} from "../constants/tree-display";
import {
  buildTreeMemberDealPlan,
  recordTreeMemberArrival,
  resolveMemberArrivalFolds,
} from "./tree-member-arrival";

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

const root = member("root", 1, 48, 48);
const parent = member("parent", 2, 48, 340);
const newChild = member("new-child", 2, 234, 340);
const newGrandchild = member("new-grandchild", 3, 48, 632);

function treeWith(members: TreeMemberView[]): FamilyTreeData {
  return {
    familyId: "family-1",
    treeRevision: 3,
    context: {
      rootContext: "family",
      groupContext: null,
      groupName: null,
      rootState: "configured",
      rootMemberIds: ["root"],
    },
    summary: {
      activeMemberCount: members.length,
      visibleMemberCount: members.length,
      hiddenMemberCount: 0,
      relationshipCount: 2,
      generationCount: 3,
      layout: {
        width: 500,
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
    members,
    relationships: [
      {
        relationshipId: "rel-parent",
        kind: "parent_child",
        fromMemberId: "root",
        toMemberId: "parent",
        subtype: "biological",
        roleLabel: null,
        startedYear: null,
        endedYear: null,
      },
      {
        relationshipId: "rel-new-grandchild",
        kind: "parent_child",
        fromMemberId: "parent",
        toMemberId: "new-grandchild",
        subtype: "biological",
        roleLabel: null,
        startedYear: null,
        endedYear: null,
      },
    ],
  };
}

function createMemoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => {
      values.delete(key);
    },
    setItem: (key, value) => {
      values.set(key, value);
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("tree member arrival", () => {
  it("deals a new member from a deck below the visible tree with branch lead delay", () => {
    const tree = treeWith([root, parent, newChild]);
    const plan = buildTreeMemberDealPlan({ tree, memberIds: [newChild.memberId] });
    expect(plan).not.toBeNull();
    expect(plan?.deckCenter).toEqual({ x: (48 + (234 + 156)) / 2, y: 340 + 204 + 36 });
    expect(plan?.deals).toEqual([
      {
        memberId: "new-child",
        delayMs: TREE_DEAL_BRANCH_LEAD_MS,
        start: { x: (48 + 390) / 2 - 78, y: 580 - 102 },
      },
    ]);
  });

  it("orders deal stagger by generation then sibling position", () => {
    const tree = treeWith([root, parent, newChild, newGrandchild]);
    const plan = buildTreeMemberDealPlan({
      tree,
      memberIds: [newGrandchild.memberId, newChild.memberId],
    });
    expect(plan?.deals.map((deal) => [deal.memberId, deal.delayMs])).toEqual([
      ["new-child", TREE_DEAL_BRANCH_LEAD_MS],
      ["new-grandchild", TREE_DEAL_BRANCH_LEAD_MS + TREE_DEAL_GENERATION_STAGGER_MS],
    ]);
  });

  it("returns null when no arriving member is visible", () => {
    expect(buildTreeMemberDealPlan({ tree: treeWith([root]), memberIds: ["missing"] })).toBeNull();
  });

  it("expands folded branches to reveal an arrived member and consumes the marker", () => {
    const sessionStorage = createMemoryStorage();
    const localStorage = createMemoryStorage();
    vi.stubGlobal("window", { sessionStorage, localStorage });
    const tree = treeWith([root, parent, newGrandchild]);
    recordTreeMemberArrival({ familyId: "family-1", memberId: "new-grandchild", treeRevision: 4 });
    const resolved = resolveMemberArrivalFolds({
      familyId: "family-1",
      scopeKey: "family",
      tree,
      baseCollapsedKeys: ["parent"],
    });
    expect(resolved).toEqual({ collapsedKeys: [], arrivedMemberIds: ["new-grandchild"] });
    expect(localStorage.getItem("ourroots:tree:folds:family-1:family")).toBe("[]");
    expect(sessionStorage.getItem("our-roots:tree-member-arrival:family-1")).toBeNull();
    expect(
      resolveMemberArrivalFolds({
        familyId: "family-1",
        scopeKey: "family",
        tree,
        baseCollapsedKeys: ["parent"],
      }),
    ).toEqual({ collapsedKeys: ["parent"], arrivedMemberIds: [] });
  });

  it("stagger uses sibling order within one generation", () => {
    const sibling = member("new-sibling", 2, 420, 340);
    const tree = treeWith([root, parent, newChild, sibling]);
    const plan = buildTreeMemberDealPlan({
      tree,
      memberIds: [sibling.memberId, newChild.memberId],
    });
    expect(plan?.deals.map((deal) => [deal.memberId, deal.delayMs])).toEqual([
      ["new-child", TREE_DEAL_BRANCH_LEAD_MS],
      ["new-sibling", TREE_DEAL_BRANCH_LEAD_MS + TREE_DEAL_SIBLING_STAGGER_MS],
    ]);
  });
});
