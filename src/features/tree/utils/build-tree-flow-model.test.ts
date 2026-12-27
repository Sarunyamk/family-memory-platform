import { describe, expect, it } from "vitest";
import type { FamilyTreeData } from "../types";
import { buildTreeFlowModel } from "./build-tree-flow-model";
import { buildTreeRelationshipSummaries } from "./build-tree-relationship-summaries";
import { getTreeRootCenter } from "./get-tree-root-center";

const TREE: FamilyTreeData = {
  familyId: "family-1",
  treeRevision: 4,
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
    relationshipCount: 4,
    generationCount: 2,
    layout: {
      width: 800,
      height: 400,
      cardWidth: 156,
      cardHeight: 204,
      columnGap: 30,
      rowGap: 88,
      padding: 48,
      rowCount: 2,
      columnCount: 2,
    },
  },
  members: [
    {
      memberId: "root-a",
      nickname: "สมชาย",
      alias: "ปู่ใหญ่",
      birthYear: 2480,
      birthYearUnknown: false,
      deathYear: null,
      lifeStatus: "living",
      effectiveGeneration: 1,
      computedGeneration: 1,
      hasOverride: false,
      generationConflict: false,
      position: { x: 48, y: 48 },
    },
    {
      memberId: "root-b",
      nickname: "สมศรี",
      alias: null,
      birthYear: 2482,
      birthYearUnknown: false,
      deathYear: null,
      lifeStatus: "living",
      effectiveGeneration: 1,
      computedGeneration: 1,
      hasOverride: false,
      generationConflict: false,
      position: { x: 234, y: 48 },
    },
    {
      memberId: "child-1",
      nickname: "สมปอง",
      alias: null,
      birthYear: 2505,
      birthYearUnknown: false,
      deathYear: null,
      lifeStatus: "living",
      effectiveGeneration: 2,
      computedGeneration: 2,
      hasOverride: false,
      generationConflict: false,
      position: { x: 48, y: 340 },
    },
    {
      memberId: "child-2",
      nickname: "สมหมาย",
      alias: "น้องเล็ก",
      birthYear: null,
      birthYearUnknown: true,
      deathYear: 2550,
      lifeStatus: "deceased",
      effectiveGeneration: 2,
      computedGeneration: 2,
      hasOverride: true,
      generationConflict: false,
      position: { x: 234, y: 340 },
    },
  ],
  relationships: [
    {
      relationshipId: "rel-partner",
      kind: "partner",
      fromMemberId: "root-b",
      toMemberId: "root-a",
      subtype: "married",
      roleLabel: null,
      startedYear: 2503,
      endedYear: null,
    },
    {
      relationshipId: "rel-parent-a",
      kind: "parent_child",
      fromMemberId: "root-a",
      toMemberId: "child-1",
      subtype: "biological",
      roleLabel: "พ่อ",
      startedYear: null,
      endedYear: null,
    },
    {
      relationshipId: "rel-parent-b",
      kind: "parent_child",
      fromMemberId: "root-b",
      toMemberId: "child-2",
      subtype: "step",
      roleLabel: null,
      startedYear: null,
      endedYear: null,
    },
    {
      relationshipId: "rel-missing",
      kind: "parent_child",
      fromMemberId: "root-a",
      toMemberId: "not-visible",
      subtype: "unknown",
      roleLabel: null,
      startedYear: null,
      endedYear: null,
    },
  ],
};

describe("buildTreeFlowModel", () => {
  it("maps server positions and member cards without recomputing layout", () => {
    const model = buildTreeFlowModel({ tree: TREE, selectedMemberId: "child-1" });
    expect(model.nodes).toHaveLength(4);
    const rootA = model.nodes.find((node) => node.id === "root-a");
    expect(rootA).toMatchObject({
      type: "member",
      position: { x: 48, y: 48 },
      style: { width: 156, height: 204 },
      draggable: false,
      connectable: false,
      data: {
        memberId: "root-a",
        nickname: "สมชาย",
        alias: "ปู่ใหญ่",
        birthYearLabel: "พ.ศ. 2480",
        lifeYearsLabel: "พ.ศ. 2480",
        generationNumeral: "๑",
        lifeStatusLabel: "มีชีวิต",
        generationLabel: "รุ่นที่ 1",
        isRoot: true,
        isSelected: false,
      },
    });
    expect(rootA?.ariaLabel).toContain("จุดเริ่มต้นผัง");
    expect(rootA?.ariaLabel).toContain("ปู่ใหญ่");

    const child1 = model.nodes.find((node) => node.id === "child-1");
    expect(child1?.data.isSelected).toBe(true);
    expect(child1?.ariaLabel).toContain("เลือกอยู่");

    const child2 = model.nodes.find((node) => node.id === "child-2");
    expect(child2?.data).toMatchObject({
      birthYearLabel: "ไม่ทราบปีเกิด",
      lifeStatusLabel: "เสียชีวิต",
      generationTone: "accent",
    });
  });

  it("connects partners from card edge to card edge and branches children from their parent anchor", () => {
    const model = buildTreeFlowModel({ tree: TREE, selectedMemberId: null });
    expect(model.edges).toHaveLength(3);

    const partner = model.edges.find((edge) => edge.id === "rel-partner");
    expect(partner).toMatchObject({
      source: "root-a",
      target: "root-b",
      sourceHandle: "right",
      targetHandle: "left",
      data: {
        tone: "partner",
        segments: [{ path: "M 204 150 H 234", dash: "10 5" }],
      },
    });
    expect(partner?.markerEnd).toBeUndefined();

    const parentA = model.edges.find((edge) => edge.id === "parent-branch:child-1");
    expect(parentA).toMatchObject({
      source: "root-a",
      target: "child-1",
      sourceHandle: "bottom",
      targetHandle: "top",
      data: {
        tone: "parent",
        segments: [{ path: "M 126 252 V 309.2 H 126 V 336" }],
      },
    });
    expect(parentA?.markerEnd).toBeDefined();

    const parentB = model.edges.find((edge) => edge.id === "parent-branch:child-2");
    expect(parentB?.data).toMatchObject({
      tone: "parent",
      segments: [{ path: "M 312 252 V 309.2 H 312 V 336", dash: "6 4" }],
    });
    expect(JSON.stringify(model.edges)).not.toContain("พ่อแม่สายเลือด");
    expect(JSON.stringify(model.edges)).not.toContain("คู่สมรส");
  });

  it("highlights edges directly tied to the selected member and dims unrelated edges", () => {
    const childSelected = buildTreeFlowModel({ tree: TREE, selectedMemberId: "child-1" });
    const partner = childSelected.edges.find((edge) => edge.id === "rel-partner");
    expect(partner?.data).toMatchObject({ highlighted: false, dimmed: true });
    const childBranch = childSelected.edges.find((edge) => edge.id === "parent-branch:child-1");
    expect(childBranch?.data).toMatchObject({ highlighted: true, dimmed: false });
    const siblingBranch = childSelected.edges.find((edge) => edge.id === "parent-branch:child-2");
    expect(siblingBranch?.data).toMatchObject({ highlighted: false, dimmed: true });

    const parentSelected = buildTreeFlowModel({ tree: TREE, selectedMemberId: "root-a" });
    const partnerForParent = parentSelected.edges.find((edge) => edge.id === "rel-partner");
    expect(partnerForParent?.data).toMatchObject({ highlighted: true, dimmed: false });
    const ownChild = parentSelected.edges.find((edge) => edge.id === "parent-branch:child-1");
    expect(ownChild?.data).toMatchObject({ highlighted: true, dimmed: false });
    const otherParentChild = parentSelected.edges.find(
      (edge) => edge.id === "parent-branch:child-2",
    );
    expect(otherParentChild?.data).toMatchObject({ highlighted: false, dimmed: true });

    const noneSelected = buildTreeFlowModel({ tree: TREE, selectedMemberId: null });
    expect(noneSelected.edges.every((edge) => edge.data?.highlighted === undefined)).toBe(true);
  });

  it("routes children from the partner line midpoint through a shared sibling bus without edge labels", () => {
    const busTree: FamilyTreeData = {
      ...TREE,
      relationships: [
        ...TREE.relationships.slice(0, 1),
        {
          relationshipId: "parent-a-1",
          kind: "parent_child",
          fromMemberId: "root-a",
          toMemberId: "child-1",
          subtype: "biological",
          roleLabel: null,
          startedYear: null,
          endedYear: null,
        },
        {
          relationshipId: "parent-b-1",
          kind: "parent_child",
          fromMemberId: "root-b",
          toMemberId: "child-1",
          subtype: "biological",
          roleLabel: null,
          startedYear: null,
          endedYear: null,
        },
        {
          relationshipId: "parent-a-2",
          kind: "parent_child",
          fromMemberId: "root-a",
          toMemberId: "child-2",
          subtype: "biological",
          roleLabel: null,
          startedYear: null,
          endedYear: null,
        },
        {
          relationshipId: "parent-b-2",
          kind: "parent_child",
          fromMemberId: "root-b",
          toMemberId: "child-2",
          subtype: "adoptive",
          roleLabel: null,
          startedYear: null,
          endedYear: null,
        },
      ],
    };
    const model = buildTreeFlowModel({ tree: busTree, selectedMemberId: null });
    expect(model.edges).toHaveLength(4);

    const stem = model.edges.find((edge) => edge.id === "parent-stem:root-a|root-b");
    expect(stem).toMatchObject({
      data: {
        tone: "trunk",
        segments: [{ path: "M 219 150 V 304 M 126 304 H 312" }],
      },
    });
    expect(stem?.markerEnd).toBeUndefined();

    const child1Branch = model.edges.find((edge) => edge.id === "parent-branch:child-1");
    expect(child1Branch).toMatchObject({
      data: {
        tone: "parent",
        segments: [{ path: "M 126 304 V 336" }],
      },
    });

    const child2Branch = model.edges.find((edge) => edge.id === "parent-branch:child-2");
    expect(child2Branch?.data?.segments).toEqual([
      { path: "M 309.5 304 V 336", dash: undefined },
      { path: "M 314.5 304 V 336", dash: "10 6" },
    ]);
    expect(JSON.stringify(model.edges)).not.toContain("พ่อแม่สายเลือด");
    expect(JSON.stringify(model.edges)).not.toContain("คู่สมรส");
  });

  it("centers the configured root couple for initial and go-to-root views", () => {
    expect(getTreeRootCenter(TREE)).toEqual({ x: 219, y: 150 });
  });

  it("tags edges with source relationship ids for arrival classification", () => {
    const model = buildTreeFlowModel({ tree: TREE, selectedMemberId: null });
    expect(model.edges.find((edge) => edge.id === "rel-partner")?.data?.relationshipIds).toEqual([
      "rel-partner",
    ]);
    expect(
      model.edges.find((edge) => edge.id === "parent-branch:child-1")?.data?.relationshipIds,
    ).toEqual(["rel-parent-a"]);

    const coupleParentsTree: FamilyTreeData = {
      ...TREE,
      relationships: [
        ...TREE.relationships.slice(0, 1),
        {
          relationshipId: "pc-a",
          kind: "parent_child",
          fromMemberId: "root-a",
          toMemberId: "child-1",
          subtype: "biological",
          roleLabel: null,
          startedYear: null,
          endedYear: null,
        },
        {
          relationshipId: "pc-b",
          kind: "parent_child",
          fromMemberId: "root-b",
          toMemberId: "child-1",
          subtype: "adoptive",
          roleLabel: null,
          startedYear: null,
          endedYear: null,
        },
      ],
    };
    const coupleModel = buildTreeFlowModel({ tree: coupleParentsTree, selectedMemberId: null });
    expect(
      coupleModel.edges.find((edge) => edge.id === "parent-branch:child-1")?.data?.relationshipIds,
    ).toEqual(["pc-a", "pc-b", "rel-partner"]);
  });

  it("builds readable relationship sentences for the selected member", () => {
    expect(buildTreeRelationshipSummaries(TREE, "child-1")).toEqual([
      "สมชาย เป็นพ่อแม่ของ สมปอง — พ่อแม่สายเลือด (พ่อ)",
    ]);
    expect(buildTreeRelationshipSummaries(TREE, "root-a")).toEqual([
      "สมศรี กับ สมชาย — คู่สมรส",
      "สมชาย เป็นพ่อแม่ของ สมปอง — พ่อแม่สายเลือด (พ่อ)",
    ]);
  });
});
