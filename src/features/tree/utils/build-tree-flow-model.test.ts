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

  it("connects partners and children with organic branch edges without subtype styling", () => {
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
        heart: { kind: "couple" },
      },
    });
    expect(partner?.markerEnd).toBeUndefined();
    expect(partner?.data?.segments).toHaveLength(1);
    expect(partner?.data?.segments[0]?.path).toMatch(/^M .+ C /);
    expect(partner?.data?.segments[0]?.dash).toBeUndefined();
    expect(partner?.data?.heart?.x).toBeCloseTo(219, 1);
    expect(partner?.data?.heart?.y).toBeCloseTo(150, 1);
    expect(partner?.data?.leaves?.length).toBeGreaterThanOrEqual(2);
    expect(partner?.data?.strokeWidth).toBeGreaterThan(0);

    const parentA = model.edges.find((edge) => edge.id === "parent-branch:child-1");
    expect(parentA).toMatchObject({
      source: "root-a",
      target: "child-1",
      sourceHandle: "bottom",
      targetHandle: "top",
      data: { tone: "parent" },
    });
    expect(parentA?.markerEnd).toBeUndefined();
    expect(parentA?.data?.segments).toHaveLength(1);
    expect(parentA?.data?.segments[0]?.path).toMatch(/^M .+ C /);
    expect(parentA?.data?.segments[0]?.dash).toBeUndefined();
    expect(parentA?.data?.heart).toBeUndefined();
    expect(parentA?.data?.leaves?.length).toBeGreaterThanOrEqual(1);
    expect(parentA?.data?.strokeWidth).toBeGreaterThan(0);

    const parentB = model.edges.find((edge) => edge.id === "parent-branch:child-2");
    expect(parentB?.data?.segments).toHaveLength(1);
    expect(parentB?.data?.segments[0]?.path).toMatch(/^M .+ C /);
    expect(parentB?.data?.segments[0]?.dash).toBeUndefined();
    expect(parentB?.markerEnd).toBeUndefined();
    expect(JSON.stringify(model.edges)).not.toContain("พ่อแม่สายเลือด");
    expect(JSON.stringify(model.edges)).not.toContain("คู่สมรส");
  });

  it("uses a broken heart for former partners and a whole heart for married/partnered", () => {
    for (const subtype of ["married", "partnered"] as const) {
      const tree: FamilyTreeData = {
        ...TREE,
        relationships: TREE.relationships.map((relationship) =>
          relationship.relationshipId === "rel-partner"
            ? { ...relationship, subtype }
            : relationship,
        ),
      };
      const partner = buildTreeFlowModel({ tree, selectedMemberId: null }).edges.find(
        (edge) => edge.id === "rel-partner",
      );
      expect(partner?.data?.heart?.kind).toBe("couple");
    }
    const formerTree: FamilyTreeData = {
      ...TREE,
      relationships: TREE.relationships.map((relationship) =>
        relationship.relationshipId === "rel-partner"
          ? { ...relationship, subtype: "former" }
          : relationship,
      ),
    };
    const former = buildTreeFlowModel({ tree: formerTree, selectedMemberId: null }).edges.find(
      (edge) => edge.id === "rel-partner",
    );
    expect(former?.data?.heart?.kind).toBe("former");
    expect(former?.data?.leaves?.length).toBeGreaterThanOrEqual(1);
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
      data: { tone: "trunk" },
    });
    expect(stem?.markerEnd).toBeUndefined();
    expect(stem?.data?.segments).toHaveLength(1);
    expect(stem?.data?.segments[0]?.path).toMatch(/^M .+ C /);
    expect(stem?.data?.segments[0]?.dash).toBeUndefined();
    expect(stem?.data?.leaves?.length).toBeGreaterThanOrEqual(1);

    const child1Branch = model.edges.find((edge) => edge.id === "parent-branch:child-1");
    expect(child1Branch).toMatchObject({
      source: "root-a",
      target: "child-1",
      data: { tone: "parent" },
    });
    expect(child1Branch?.markerEnd).toBeUndefined();
    expect(child1Branch?.data?.segments).toHaveLength(1);
    expect(child1Branch?.data?.segments[0]?.path).toMatch(/^M .+ C /);
    expect(child1Branch?.data?.segments[0]?.dash).toBeUndefined();

    const child2Branch = model.edges.find((edge) => edge.id === "parent-branch:child-2");
    expect(child2Branch?.data?.segments).toHaveLength(1);
    expect(child2Branch?.data?.segments[0]?.path).toMatch(/^M .+ C /);
    expect(child2Branch?.data?.segments[0]?.dash).toBeUndefined();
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

  it("caps total leaves for large trees while keeping branch edges connected", () => {
    const members = Array.from({ length: 320 }, (_, index) => ({
      memberId: `m-${index}`,
      nickname: `m-${index}`,
      alias: null,
      birthYear: 2480,
      birthYearUnknown: false,
      deathYear: null,
      lifeStatus: "living" as const,
      effectiveGeneration: index === 0 ? 1 : 2,
      computedGeneration: index === 0 ? 1 : 2,
      hasOverride: false,
      generationConflict: false,
      position: {
        x: 48 + (index === 0 ? 0 : index - 1) * (156 + 56),
        y: index === 0 ? 48 : 48 + 204 + 104,
      },
    }));
    const relationships: FamilyTreeData["relationships"] = members
      .slice(1)
      .map((member, index) => ({
        relationshipId: `rel-${index}`,
        kind: "parent_child" as const,
        fromMemberId: "m-0",
        toMemberId: member.memberId,
        subtype: "biological" as const,
        roleLabel: null,
        startedYear: null,
        endedYear: null,
      }));
    const largeTree: FamilyTreeData = {
      ...TREE,
      context: { ...TREE.context, rootMemberIds: ["m-0"] },
      summary: {
        ...TREE.summary,
        activeMemberCount: 320,
        visibleMemberCount: 320,
        relationshipCount: relationships.length,
      },
      members,
      relationships,
    };
    const model = buildTreeFlowModel({ tree: largeTree, selectedMemberId: null });
    expect(model.edges.length).toBeGreaterThan(300);
    const totalLeaves = model.edges.reduce(
      (sum, edge) => sum + (edge.data?.leaves?.length ?? 0),
      0,
    );
    expect(totalLeaves).toBeGreaterThan(0);
    expect(totalLeaves).toBeLessThanOrEqual(600);
    expect(
      model.edges.every(
        (edge) =>
          edge.data?.segments.length === 1 &&
          edge.data.segments[0]?.path.startsWith("M ") &&
          edge.data.segments[0]?.path.includes(" C "),
      ),
    ).toBe(true);
  });
});
