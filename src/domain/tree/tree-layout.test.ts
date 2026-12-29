import { performance } from "node:perf_hooks";
import { describe, expect, it } from "vitest";
import { TREE_LAYOUT_METRICS } from "@/domain/constants/tree";
import { buildParentSetKey } from "@/domain/tree/sibling-order";
import { buildSyntheticTreeDataset, syntheticTreeLayoutInput } from "./tree-performance-dataset";
import {
  computeTreeLayout,
  type TreeLayoutMember,
  type TreeLayoutRelationship,
  type TreeLayoutSiblingOrder,
} from "./tree-layout";

const BASE_TIME = Date.UTC(2026, 0, 1);

function member(memberId: string, effectiveGeneration: number, offset: number): TreeLayoutMember {
  return { memberId, createdAt: new Date(BASE_TIME + offset * 1000), effectiveGeneration };
}

function relation(
  relationshipId: string,
  kind: "parent_child" | "partner",
  fromMemberId: string,
  toMemberId: string,
  subtype: "biological" | "married" | "partnered" | "former" = kind === "parent_child"
    ? "biological"
    : "married",
): TreeLayoutRelationship {
  return { relationshipId, kind, fromMemberId, toMemberId, subtype };
}

describe("tree branch and layout computation", () => {
  it("includes roots, descendants, and partners without expanding partner families", () => {
    const members = [
      member("r1", 1, 0),
      member("r2", 1, 1),
      member("s1", 2, 2),
      member("sp1", 1, 3),
      member("sp2", 1, 4),
      member("ss", 2, 5),
      member("sc", 3, 6),
      member("c1", 2, 7),
      member("c2", 2, 8),
      member("g1", 3, 9),
      member("d1", 1, 10),
    ];
    const relationships = [
      relation("part-root", "partner", "r1", "r2"),
      relation("r1-c1", "parent_child", "r1", "c1"),
      relation("r2-c1", "parent_child", "r2", "c1"),
      relation("r1-c2", "parent_child", "r1", "c2"),
      relation("r2-c2", "parent_child", "r2", "c2"),
      relation("c1-c2-g1", "parent_child", "c1", "g1"),
      relation("c2-c1-g1", "parent_child", "c2", "g1"),
      relation("part-c1-s1", "partner", "c1", "s1"),
      relation("sp1-s1", "parent_child", "sp1", "s1"),
      relation("sp2-s1", "parent_child", "sp2", "s1"),
      relation("sp1-ss", "parent_child", "sp1", "ss"),
      relation("sp2-ss", "parent_child", "sp2", "ss"),
      relation("part-s1-former", "partner", "s1", "sc"),
      relation("s1-sc", "parent_child", "s1", "sc"),
      relation("d1-partner", "partner", "d1", "r1"),
    ];
    const result = computeTreeLayout({
      members,
      relationships,
      siblingOrders: [],
      rootMemberIds: ["r1", "r2"],
    });

    const visible = new Set(result.nodes.map((node) => node.memberId));
    expect([...visible].sort()).toEqual(["c1", "c2", "d1", "g1", "r1", "r2", "s1"]);
    expect(result.activeMemberCount).toBe(11);
    expect(result.visibleMemberCount).toBe(7);
    expect(result.hiddenMemberCount).toBe(4);
    const edgeIds = result.relationships.map((edge) => edge.relationshipId).sort();
    expect(edgeIds).toEqual(
      [
        "c1-c2-g1",
        "c2-c1-g1",
        "d1-partner",
        "part-c1-s1",
        "part-root",
        "r1-c1",
        "r1-c2",
        "r2-c1",
        "r2-c2",
      ].sort(),
    );
    // d1 partners r1, so it is a partner of the root and is included once;
    // sc, sp1, sp2, and ss stay outside because s1 is only a partner.
    expect(result.nodes.filter((node) => node.memberId === "d1")).toHaveLength(1);
    const generations = new Map(members.map((m) => [m.memberId, m.effectiveGeneration]));
    expect(result.generationCount).toBe(3);
    for (const node of result.nodes) {
      const expectedRow = (generations.get(node.memberId) ?? 1) - 1;
      expect(node.row).toBe(expectedRow);
    }
  });

  it("orders siblings per stored order, appends new children last, and keeps partners adjacent", () => {
    const members = [
      member("r", 1, 0),
      member("p", 1, 1),
      member("c1", 2, 2),
      member("c2", 2, 3),
      member("c3", 2, 4),
      member("c4", 2, 5),
      member("cp", 2, 6),
    ];
    const relationships = [
      relation("rel-root-partner", "partner", "p", "r"),
      relation("rel-r-c1", "parent_child", "r", "c1"),
      relation("rel-r-c2", "parent_child", "r", "c2"),
      relation("rel-r-c3", "parent_child", "r", "c3"),
      relation("rel-r-c4", "parent_child", "r", "c4"),
      relation("rel-c2-partner", "partner", "c2", "cp"),
    ];
    const siblingOrders: TreeLayoutSiblingOrder[] = [
      {
        parentSetKey: buildParentSetKey(["r"]),
        orderedChildMemberIds: ["c3", "c1", "c2"],
      },
    ];
    const result = computeTreeLayout({
      members,
      relationships,
      siblingOrders,
      rootMemberIds: ["r"],
    });
    const position = new Map(result.nodes.map((node) => [node.memberId, node]));
    expect(position.get("r")?.y).toBe(TREE_LAYOUT_METRICS.padding);
    expect(position.get("p")?.y).toBe(TREE_LAYOUT_METRICS.padding);
    expect(position.get("p")?.x).toBe(
      (position.get("r")?.x ?? 0) + TREE_LAYOUT_METRICS.cardWidth + TREE_LAYOUT_METRICS.columnGap,
    );
    const children = ["c3", "c1", "c2", "c4"].map((id) => position.get(id));
    expect(children.every((node) => node !== undefined)).toBe(true);
    const xs = children.map((node) => node?.x ?? 0);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(new Set(xs).size).toBe(4);
    expect(position.get("c2")?.y).toBe(
      TREE_LAYOUT_METRICS.padding + TREE_LAYOUT_METRICS.cardHeight + TREE_LAYOUT_METRICS.rowGap,
    );
    expect(position.get("cp")?.x).toBe(
      (position.get("c2")?.x ?? 0) + TREE_LAYOUT_METRICS.cardWidth + TREE_LAYOUT_METRICS.columnGap,
    );

    // Same logical graph with reordered input arrays yields identical positions.
    const shuffled = computeTreeLayout({
      members: [...members].reverse(),
      relationships: [...relationships].reverse(),
      siblingOrders,
      rootMemberIds: ["r"],
    });
    expect(
      shuffled.nodes.map((node) => ({
        memberId: node.memberId,
        x: node.x,
        y: node.y,
        row: node.row,
        column: node.column,
      })),
    ).toEqual(
      result.nodes.map((node) => ({
        memberId: node.memberId,
        x: node.x,
        y: node.y,
        row: node.row,
        column: node.column,
      })),
    );
  });

  it("anchors children under their own parents instead of centering the whole generation row", () => {
    const members = [
      member("r", 1, 0),
      member("p", 1, 1),
      member("c1", 2, 2),
      member("cp1", 2, 3),
      member("c2", 2, 4),
      member("cp2", 2, 5),
      member("c3", 2, 6),
      member("cp3", 2, 7),
      member("c4", 2, 8),
      member("cp4", 2, 9),
      member("g1", 3, 10),
      member("g2", 3, 11),
    ];
    const relationships = [
      relation("rel-root-partner", "partner", "r", "p"),
      ...["c1", "c2", "c3", "c4"].flatMap((childId) => [
        relation(`rel-r-${childId}`, "parent_child", "r", childId),
        relation(`rel-${childId}-partner`, "partner", childId, `cp${childId.slice(1)}`),
      ]),
      relation("rel-c1-g1", "parent_child", "c1", "g1"),
      relation("rel-cp1-g1", "parent_child", "cp1", "g1"),
      relation("rel-c1-g2", "parent_child", "c1", "g2"),
      relation("rel-cp1-g2", "parent_child", "cp1", "g2"),
    ];
    const result = computeTreeLayout({
      members,
      relationships,
      siblingOrders: [],
      rootMemberIds: ["r"],
    });
    const position = new Map(result.nodes.map((node) => [node.memberId, node]));
    const c1 = position.get("c1");
    const cp1 = position.get("cp1");
    const g1 = position.get("g1");
    const g2 = position.get("g2");
    expect(c1).toBeDefined();
    expect(cp1).toBeDefined();
    expect(g1?.y).toBeGreaterThan(c1?.y ?? 0);
    expect(g1?.x).toBe(c1?.x);
    expect(g2?.x).toBe(cp1?.x);
    const gx = [g1?.x ?? 0, g2?.x ?? 0];
    expect(gx).toEqual([...gx].sort((a, b) => a - b));
  });

  it("centers a member between multiple partners including a former partner", () => {
    const members = [member("r", 1, 0), member("m", 2, 1), member("p1", 2, 2), member("p2", 2, 3)];
    const relationships = [
      relation("rel-r-m", "parent_child", "r", "m"),
      relation("rel-m-p1", "partner", "m", "p1", "partnered"),
      relation("rel-m-p2", "partner", "m", "p2", "former"),
    ];
    const result = computeTreeLayout({
      members,
      relationships,
      siblingOrders: [],
      rootMemberIds: ["r"],
    });
    const position = new Map(result.nodes.map((node) => [node.memberId, node]));
    const m = position.get("m");
    const p1 = position.get("p1");
    const p2 = position.get("p2");
    expect(m).toBeDefined();
    expect(p1).toBeDefined();
    expect(p2).toBeDefined();
    expect(p1?.x).toBeLessThan(m?.x ?? 0);
    expect(m?.x).toBeLessThan(p2?.x ?? 0);
    const stride = TREE_LAYOUT_METRICS.cardWidth + TREE_LAYOUT_METRICS.columnGap;
    expect((m?.x ?? 0) - (p1?.x ?? 0)).toBe(stride);
    expect((p2?.x ?? 0) - (m?.x ?? 0)).toBe(stride);
    expect((p1?.x ?? 0) + (p2?.x ?? 0)).toBe((m?.x ?? 0) * 2);
    // Deterministic regardless of input ordering.
    const shuffled = computeTreeLayout({
      members: [...members].reverse(),
      relationships: [...relationships].reverse(),
      siblingOrders: [],
      rootMemberIds: ["r"],
    });
    expect(shuffled.nodes).toEqual(result.nodes);
  });

  it("uses effective generations for rows and returns an empty snapshot when no root is set", () => {
    const withOverride = computeTreeLayout({
      members: [member("r", 5, 0), member("c", 6, 1), member("d", 1, 2)],
      relationships: [relation("r-c", "parent_child", "r", "c")],
      siblingOrders: [],
      rootMemberIds: ["r"],
    });
    expect(withOverride.generationCount).toBe(2);
    expect(withOverride.nodes.find((node) => node.memberId === "r")?.row).toBe(0);
    expect(withOverride.nodes.find((node) => node.memberId === "c")?.row).toBe(1);
    expect(withOverride.hiddenMemberCount).toBe(1);

    const unset = computeTreeLayout({
      members: [member("r", 1, 0), member("c", 2, 1)],
      relationships: [relation("r-c", "parent_child", "r", "c")],
      siblingOrders: [],
      rootMemberIds: [],
    });
    expect(unset).toMatchObject({
      nodes: [],
      relationships: [],
      activeMemberCount: 2,
      visibleMemberCount: 0,
      hiddenMemberCount: 2,
      generationCount: 0,
      layout: { width: 0, height: 0, rowCount: 0, columnCount: 0 },
    });
  });

  it("lays out 300 and 1,000 synthetic members across 10 generations deterministically", () => {
    for (const memberCount of [300, 1_000]) {
      const dataset = buildSyntheticTreeDataset({ memberCount, generationCount: 10 });
      const input = syntheticTreeLayoutInput(dataset);
      const startedAt = performance.now();
      const result = computeTreeLayout(input);
      const elapsedMs = performance.now() - startedAt;
      expect(result.activeMemberCount).toBe(memberCount);
      expect(result.visibleMemberCount).toBe(memberCount);
      expect(result.hiddenMemberCount).toBe(0);
      expect(result.generationCount).toBe(10);
      expect(result.nodes).toHaveLength(memberCount);
      expect(result.relationships).toHaveLength(dataset.relationships.length);
      expect(result.layout.rowCount).toBe(10);
      const coordinates = new Set(result.nodes.map((node) => `${node.x}:${node.y}`));
      expect(coordinates.size).toBe(memberCount);
      const xById = new Map(result.nodes.map((node) => [node.memberId, node.x]));
      for (const group of dataset.siblingGroups) {
        const xs = group.orderedChildMemberIds.map((id) => xById.get(id) ?? -1);
        expect(xs).toEqual([...xs].sort((a, b) => a - b));
      }
      const repeat = computeTreeLayout(input);
      expect(repeat.nodes).toEqual(result.nodes);
      expect(elapsedMs).toBeLessThan(2_000);
    }
  });
});
