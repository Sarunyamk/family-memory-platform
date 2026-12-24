import type { RelationshipKind, RelationshipSubtype } from "@/domain/constants/relationships";
import { TREE_LAYOUT_METRICS } from "@/domain/constants/tree";
import { buildParentSetKeysByChild, computeEffectiveChildOrder } from "@/domain/tree/sibling-order";

export type TreeLayoutMember = {
  memberId: string;
  createdAt: Date;
  effectiveGeneration: number;
};

export type TreeLayoutRelationship = {
  relationshipId: string;
  kind: RelationshipKind;
  fromMemberId: string;
  toMemberId: string;
  subtype: RelationshipSubtype;
};

export type TreeLayoutSiblingOrder = {
  parentSetKey: string;
  orderedChildMemberIds: readonly string[];
};

export type TreeLayoutNode = {
  memberId: string;
  x: number;
  y: number;
  row: number;
  column: number;
};

export type TreeLayoutMetrics = {
  width: number;
  height: number;
  cardWidth: number;
  cardHeight: number;
  columnGap: number;
  rowGap: number;
  padding: number;
  rowCount: number;
  columnCount: number;
};

export type TreeLayoutResult = {
  nodes: TreeLayoutNode[];
  relationships: TreeLayoutRelationship[];
  activeMemberCount: number;
  visibleMemberCount: number;
  hiddenMemberCount: number;
  generationCount: number;
  layout: TreeLayoutMetrics;
};

type ParentEdge = { parentId: string; childId: string };

function compareText(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function compareCreatedThenId(a: TreeLayoutMember, b: TreeLayoutMember): number {
  const timeDiff = a.createdAt.getTime() - b.createdAt.getTime();
  if (timeDiff !== 0) return timeDiff;
  return compareText(a.memberId, b.memberId);
}

function emptyLayoutMetrics(): TreeLayoutMetrics {
  return {
    width: 0,
    height: 0,
    cardWidth: TREE_LAYOUT_METRICS.cardWidth,
    cardHeight: TREE_LAYOUT_METRICS.cardHeight,
    columnGap: TREE_LAYOUT_METRICS.columnGap,
    rowGap: TREE_LAYOUT_METRICS.rowGap,
    padding: TREE_LAYOUT_METRICS.padding,
    rowCount: 0,
    columnCount: 0,
  };
}

function collectBranchMemberIds(params: {
  rootIds: readonly string[];
  childrenByParent: ReadonlyMap<string, readonly string[]>;
  partnersByMember: ReadonlyMap<string, readonly string[]>;
}): Set<string> {
  const { rootIds, childrenByParent, partnersByMember } = params;
  const lineage = new Set<string>(rootIds);
  const visible = new Set<string>(rootIds);
  const queue = [...rootIds];
  let cursor = 0;
  while (cursor < queue.length) {
    const memberId = queue[cursor];
    cursor += 1;
    if (!memberId) continue;
    for (const childId of childrenByParent.get(memberId) ?? []) {
      if (!lineage.has(childId)) {
        lineage.add(childId);
        visible.add(childId);
        queue.push(childId);
      }
    }
    // A partner is shown beside the lineage member, but we do not walk the
    // partner's own parents, siblings, or children from other relationships.
    for (const partnerId of partnersByMember.get(memberId) ?? []) {
      visible.add(partnerId);
    }
  }
  return visible;
}

/**
 * Builds a deterministic server-side layout for a Family tree context.
 *
 * Branch View contains the configured root member(s), every descendant via
 * active parent-child edges, and partners of those included members. Partner
 * edges are not used to expand ancestry/siblings/other children beyond that.
 * Generation rows follow the already-computed effective generation so
 * overrides remain visible, and sibling groups preserve the effective sibling
 * order left-to-right. No persisted coordinates or personal view state are
 * involved; identical graph/order inputs produce identical positions.
 */
export function computeTreeLayout(params: {
  members: readonly TreeLayoutMember[];
  relationships: readonly TreeLayoutRelationship[];
  siblingOrders: readonly TreeLayoutSiblingOrder[];
  rootMemberIds: readonly string[];
}): TreeLayoutResult {
  const memberById = new Map<string, TreeLayoutMember>();
  for (const member of params.members) {
    if (!memberById.has(member.memberId)) memberById.set(member.memberId, member);
  }
  const activeMemberCount = memberById.size;

  const rootIds: string[] = [];
  const seenRoots = new Set<string>();
  for (const rootId of params.rootMemberIds) {
    if (memberById.has(rootId) && !seenRoots.has(rootId)) {
      seenRoots.add(rootId);
      rootIds.push(rootId);
    }
  }

  if (rootIds.length === 0) {
    return {
      nodes: [],
      relationships: [],
      activeMemberCount,
      visibleMemberCount: 0,
      hiddenMemberCount: activeMemberCount,
      generationCount: 0,
      layout: emptyLayoutMetrics(),
    };
  }

  const activeRelationships = params.relationships.filter(
    (relationship) =>
      memberById.has(relationship.fromMemberId) &&
      memberById.has(relationship.toMemberId) &&
      relationship.fromMemberId !== relationship.toMemberId,
  );

  const parentEdges: ParentEdge[] = [];
  const childrenSets = new Map<string, Set<string>>();
  const partnerSets = new Map<string, Set<string>>();
  const addToSetMap = (map: Map<string, Set<string>>, key: string, value: string): void => {
    const set = map.get(key) ?? new Set<string>();
    set.add(value);
    map.set(key, set);
  };

  for (const relationship of activeRelationships) {
    if (relationship.kind === "parent_child") {
      parentEdges.push({
        parentId: relationship.fromMemberId,
        childId: relationship.toMemberId,
      });
      addToSetMap(childrenSets, relationship.fromMemberId, relationship.toMemberId);
    } else {
      addToSetMap(partnerSets, relationship.fromMemberId, relationship.toMemberId);
      addToSetMap(partnerSets, relationship.toMemberId, relationship.fromMemberId);
    }
  }

  const childrenByParent = new Map<string, string[]>();
  for (const [parentId, children] of childrenSets) {
    childrenByParent.set(parentId, [...children].sort(compareText));
  }
  const partnersByMember = new Map<string, string[]>();
  for (const [memberId, partners] of partnerSets) {
    partnersByMember.set(memberId, [...partners].sort(compareText));
  }

  const visibleIds = collectBranchMemberIds({
    rootIds,
    childrenByParent,
    partnersByMember,
  });

  const parentKeyByChild = buildParentSetKeysByChild(parentEdges);
  const storedOrders = new Map<string, readonly string[]>();
  for (const row of params.siblingOrders) {
    storedOrders.set(row.parentSetKey, row.orderedChildMemberIds);
  }
  const childrenByParentSetKey = new Map<string, TreeLayoutMember[]>();
  for (const member of memberById.values()) {
    const key = parentKeyByChild.get(member.memberId);
    if (!key) continue;
    const list = childrenByParentSetKey.get(key) ?? [];
    list.push(member);
    childrenByParentSetKey.set(key, list);
  }
  const siblingRankByChild = new Map<string, number>();
  for (const [parentSetKey, currentChildren] of childrenByParentSetKey) {
    const effectiveOrder = computeEffectiveChildOrder({
      storedOrder: storedOrders.get(parentSetKey) ?? [],
      currentChildren: currentChildren.map((member) => ({
        memberId: member.memberId,
        createdAt: member.createdAt,
      })),
    });
    effectiveOrder.forEach((childId, rank) => siblingRankByChild.set(childId, rank));
  }

  const visibleMembers = [...visibleIds]
    .map((memberId) => memberById.get(memberId))
    .filter((member): member is TreeLayoutMember => member !== undefined);
  const uniqueGenerations = [...new Set(visibleMembers.map((m) => m.effectiveGeneration))].sort(
    (a, b) => a - b,
  );
  const rowByGeneration = new Map<number, number>();
  uniqueGenerations.forEach((generation, index) => rowByGeneration.set(generation, index));
  const membersByRow: TreeLayoutMember[][] = uniqueGenerations.map(() => []);
  for (const member of visibleMembers) {
    const row = rowByGeneration.get(member.effectiveGeneration);
    if (row === undefined) continue;
    membersByRow[row]?.push(member);
  }

  const rootOrder = new Map<string, number>();
  rootIds.forEach((memberId, index) => rootOrder.set(memberId, index));
  const parentsByChild = new Map<string, string[]>();
  for (const edge of parentEdges) {
    const list = parentsByChild.get(edge.childId) ?? [];
    if (!list.includes(edge.parentId)) list.push(edge.parentId);
    parentsByChild.set(edge.childId, list);
  }

  const columnByMember = new Map<string, number>();
  const nodes: TreeLayoutNode[] = [];
  let maxColumns = 0;

  for (let row = 0; row < membersByRow.length; row += 1) {
    const rowMembers = membersByRow[row] ?? [];
    const rowMemberIds = new Set(rowMembers.map((member) => member.memberId));

    const rootsInRow = rowMembers
      .filter((member) => rootOrder.has(member.memberId))
      .sort((a, b) => {
        const orderA = rootOrder.get(a.memberId) ?? 0;
        const orderB = rootOrder.get(b.memberId) ?? 0;
        if (orderA !== orderB) return orderA - orderB;
        return compareCreatedThenId(a, b);
      });

    const nonRootMembers = rowMembers.filter((member) => !rootOrder.has(member.memberId));
    type SiblingGroup = {
      key: string;
      anchor: number;
      members: TreeLayoutMember[];
    };
    const groupsByKey = new Map<string, TreeLayoutMember[]>();
    const anchoredIds = new Set<string>();
    const unanchored: TreeLayoutMember[] = [];

    for (const member of nonRootMembers) {
      const parents = parentsByChild.get(member.memberId) ?? [];
      const placedParentColumns = parents
        .map((parentId) => columnByMember.get(parentId))
        .filter((column): column is number => column !== undefined);
      if (placedParentColumns.length === 0) {
        unanchored.push(member);
        continue;
      }
      const key = parentKeyByChild.get(member.memberId) ?? `solo:${member.memberId}`;
      const group = groupsByKey.get(key) ?? [];
      group.push(member);
      groupsByKey.set(key, group);
      anchoredIds.add(member.memberId);
    }

    const groups: SiblingGroup[] = [];
    for (const [key, groupMembers] of groupsByKey) {
      const sortedMembers = [...groupMembers].sort((a, b) => {
        const rankA = siblingRankByChild.get(a.memberId) ?? Number.MAX_SAFE_INTEGER;
        const rankB = siblingRankByChild.get(b.memberId) ?? Number.MAX_SAFE_INTEGER;
        if (rankA !== rankB) return rankA - rankB;
        return compareCreatedThenId(a, b);
      });
      const parentColumns: number[] = [];
      const parentSet = new Set<string>();
      for (const member of sortedMembers) {
        for (const parentId of parentsByChild.get(member.memberId) ?? []) {
          if (parentSet.has(parentId)) continue;
          parentSet.add(parentId);
          const column = columnByMember.get(parentId);
          if (column !== undefined) parentColumns.push(column);
        }
      }
      const anchor =
        parentColumns.length > 0
          ? parentColumns.reduce((sum, column) => sum + column, 0) / parentColumns.length
          : Number.POSITIVE_INFINITY;
      groups.push({ key, anchor, members: sortedMembers });
    }
    groups.sort((a, b) => {
      if (a.anchor !== b.anchor) return a.anchor - b.anchor;
      return compareText(a.key, b.key);
    });

    const orderedIds: string[] = [
      ...rootsInRow.map((member) => member.memberId),
      ...groups.flatMap((group) => group.members.map((member) => member.memberId)),
    ];
    const placed = new Set(orderedIds);
    const sortedUnanchored = unanchored.sort(compareCreatedThenId);
    const pending = [...sortedUnanchored];
    const insertedUnanchored = new Set<string>();
    while (pending.length > 0) {
      const nextPending: TreeLayoutMember[] = [];
      let insertedAny = false;
      for (const member of pending) {
        const placedPartnerId = (partnersByMember.get(member.memberId) ?? []).find(
          (partnerId) => rowMemberIds.has(partnerId) && placed.has(partnerId),
        );
        if (!placedPartnerId) {
          nextPending.push(member);
          continue;
        }
        let insertAt = orderedIds.indexOf(placedPartnerId) + 1;
        while (insertAt < orderedIds.length) {
          const candidateId = orderedIds[insertAt];
          if (!candidateId || !insertedUnanchored.has(candidateId)) break;
          insertAt += 1;
        }
        orderedIds.splice(insertAt, 0, member.memberId);
        placed.add(member.memberId);
        insertedUnanchored.add(member.memberId);
        insertedAny = true;
      }
      if (!insertedAny) {
        for (const member of nextPending) {
          orderedIds.push(member.memberId);
          placed.add(member.memberId);
        }
        break;
      }
      pending.length = 0;
      pending.push(...nextPending);
    }

    // Defensive: any unanchored node not in a known group still gets a slot.
    for (const member of rowMembers) {
      if (!placed.has(member.memberId) && !anchoredIds.has(member.memberId)) {
        orderedIds.push(member.memberId);
        placed.add(member.memberId);
      }
    }

    orderedIds.forEach((memberId, column) => {
      columnByMember.set(memberId, column);
      nodes.push({
        memberId,
        x:
          TREE_LAYOUT_METRICS.padding +
          column * (TREE_LAYOUT_METRICS.cardWidth + TREE_LAYOUT_METRICS.columnGap),
        y:
          TREE_LAYOUT_METRICS.padding +
          row * (TREE_LAYOUT_METRICS.cardHeight + TREE_LAYOUT_METRICS.rowGap),
        row,
        column,
      });
    });
    maxColumns = Math.max(maxColumns, orderedIds.length);
  }

  const rowCount = membersByRow.length;
  const width =
    maxColumns > 0
      ? TREE_LAYOUT_METRICS.padding * 2 +
        maxColumns * TREE_LAYOUT_METRICS.cardWidth +
        (maxColumns - 1) * TREE_LAYOUT_METRICS.columnGap
      : 0;
  const height =
    rowCount > 0
      ? TREE_LAYOUT_METRICS.padding * 2 +
        rowCount * TREE_LAYOUT_METRICS.cardHeight +
        (rowCount - 1) * TREE_LAYOUT_METRICS.rowGap
      : 0;

  const visibleRelationships = activeRelationships
    .filter(
      (relationship) =>
        visibleIds.has(relationship.fromMemberId) && visibleIds.has(relationship.toMemberId),
    )
    .sort((a, b) => compareText(a.relationshipId, b.relationshipId));

  return {
    nodes,
    relationships: visibleRelationships,
    activeMemberCount,
    visibleMemberCount: visibleIds.size,
    hiddenMemberCount: activeMemberCount - visibleIds.size,
    generationCount: uniqueGenerations.length,
    layout: {
      width,
      height,
      cardWidth: TREE_LAYOUT_METRICS.cardWidth,
      cardHeight: TREE_LAYOUT_METRICS.cardHeight,
      columnGap: TREE_LAYOUT_METRICS.columnGap,
      rowGap: TREE_LAYOUT_METRICS.rowGap,
      padding: TREE_LAYOUT_METRICS.padding,
      rowCount,
      columnCount: maxColumns,
    },
  };
}
