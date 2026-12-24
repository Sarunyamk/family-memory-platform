import type {
  FamilyTreeData,
  TreeBranchFold,
  TreeMemberView,
  TreeRelationshipView,
} from "../types";

type FoldGraph = {
  childrenByParent: Map<string, string[]>;
  partnerIdsByMember: Map<string, string[]>;
  parentIdsByChild: Map<string, string[]>;
  groupKeyByChild: Map<string, string>;
  groupParentIds: Map<string, string[]>;
  groupChildIds: Map<string, string[]>;
  roots: string[];
};

function addToMapList(map: Map<string, string[]>, key: string, value: string): void {
  const list = map.get(key) ?? [];
  if (!list.includes(value)) list.push(value);
  map.set(key, list);
}

export function buildFoldGraph(tree: FamilyTreeData): FoldGraph {
  const memberIds = new Set(tree.members.map((member) => member.memberId));
  const childrenByParent = new Map<string, string[]>();
  const partnerIdsByMember = new Map<string, string[]>();
  const parentIdsByChild = new Map<string, string[]>();

  for (const relationship of tree.relationships) {
    if (!memberIds.has(relationship.fromMemberId) || !memberIds.has(relationship.toMemberId)) {
      continue;
    }
    if (relationship.kind === "parent_child") {
      addToMapList(childrenByParent, relationship.fromMemberId, relationship.toMemberId);
      addToMapList(parentIdsByChild, relationship.toMemberId, relationship.fromMemberId);
    } else {
      addToMapList(partnerIdsByMember, relationship.fromMemberId, relationship.toMemberId);
      addToMapList(partnerIdsByMember, relationship.toMemberId, relationship.fromMemberId);
    }
  }

  const groupKeyByChild = new Map<string, string>();
  const groupParentIds = new Map<string, string[]>();
  const groupChildIds = new Map<string, string[]>();
  for (const [childId, parentIds] of parentIdsByChild) {
    const sortedParents = [...parentIds].sort();
    const key = sortedParents.join("|");
    groupKeyByChild.set(childId, key);
    groupParentIds.set(key, sortedParents);
    addToMapList(groupChildIds, key, childId);
  }

  const roots =
    tree.context.rootMemberIds.length > 0
      ? tree.context.rootMemberIds.filter((id) => memberIds.has(id))
      : tree.members.slice(0, 1).map((member) => member.memberId);

  return {
    childrenByParent,
    partnerIdsByMember,
    parentIdsByChild,
    groupKeyByChild,
    groupParentIds,
    groupChildIds,
    roots,
  };
}

function computeVisibleMemberIdSet(params: {
  tree: FamilyTreeData;
  collapsedKeys: readonly string[];
}): Set<string> {
  const { tree, collapsedKeys } = params;
  const graph = buildFoldGraph(tree);
  const collapsed = new Set(collapsedKeys);
  const visited = new Set<string>(graph.roots);
  const queue = [...graph.roots];
  let index = 0;

  while (index < queue.length) {
    const parentId = queue[index];
    index += 1;
    if (!parentId) continue;
    for (const childId of graph.childrenByParent.get(parentId) ?? []) {
      const groupKey = graph.groupKeyByChild.get(childId);
      if (groupKey && collapsed.has(groupKey)) continue;
      if (visited.has(childId)) continue;
      visited.add(childId);
      queue.push(childId);
    }
  }

  const visible = new Set(visited);
  for (const memberId of visited) {
    for (const partnerId of graph.partnerIdsByMember.get(memberId) ?? []) {
      visible.add(partnerId);
    }
  }
  return visible;
}

export function computeVisibleTreeMemberIds(params: {
  tree: FamilyTreeData;
  collapsedKeys: readonly string[];
}): Set<string> {
  return computeVisibleMemberIdSet(params);
}

export type TreeFoldView = {
  visibleMembers: TreeMemberView[];
  visibleRelationships: TreeRelationshipView[];
  branches: TreeBranchFold[];
  hiddenMemberCount: number;
};

/**
 * Computes the client-side folded view of the server branch snapshot.
 * Folding is a personal view state: it never mutates relationships or root.
 * Partners of visible lineage members stay visible, and members reachable via
 * another open parent path stay visible (multi-path rule).
 */
export function computeTreeFoldView(params: {
  tree: FamilyTreeData;
  collapsedKeys: readonly string[];
}): TreeFoldView {
  const { tree, collapsedKeys } = params;
  const graph = buildFoldGraph(tree);
  const visibleIds = computeVisibleMemberIdSet({ tree, collapsedKeys });
  const memberById = new Map(tree.members.map((member) => [member.memberId, member]));
  const collapsed = new Set(collapsedKeys);

  const visibleMembers = tree.members.filter((member) => visibleIds.has(member.memberId));
  const visibleRelationships = tree.relationships.filter((relationship) => {
    if (!visibleIds.has(relationship.fromMemberId) || !visibleIds.has(relationship.toMemberId)) {
      return false;
    }
    if (relationship.kind !== "parent_child") return true;
    const groupKey = graph.groupKeyByChild.get(relationship.toMemberId);
    return !groupKey || !collapsed.has(groupKey);
  });

  const branches: TreeBranchFold[] = [];
  for (const [key, parentIds] of graph.groupParentIds) {
    const visibleParents = parentIds
      .map((id) => memberById.get(id))
      .filter(
        (member): member is TreeMemberView =>
          member !== undefined && visibleIds.has(member.memberId),
      )
      .sort((a, b) => a.position.x - b.position.x || a.position.y - b.position.y);
    if (visibleParents.length === 0) continue;
    const representativeParent = visibleParents[0];
    if (!representativeParent) continue;
    branches.push({
      key,
      parentMemberIds: parentIds,
      childMemberIds: graph.groupChildIds.get(key) ?? [],
      representativeParentId: representativeParent.memberId,
      collapsed: collapsed.has(key),
    });
  }
  branches.sort(
    (a, b) =>
      a.representativeParentId.localeCompare(b.representativeParentId) ||
      a.key.localeCompare(b.key),
  );

  return {
    visibleMembers,
    visibleRelationships,
    branches,
    hiddenMemberCount: tree.members.length - visibleMembers.length,
  };
}

/**
 * First visit default: show root(s) + partners + direct children, and fold any
 * branch whose children belong to a deeper generation than the first layer.
 */
export function buildDefaultCollapsedBranchKeys(tree: FamilyTreeData): string[] {
  const graph = buildFoldGraph(tree);
  const memberById = new Map(tree.members.map((member) => [member.memberId, member]));
  const rootGenerations = tree.context.rootMemberIds.flatMap((rootId) => {
    const root = memberById.get(rootId);
    return root ? [root.effectiveGeneration] : [];
  });
  const rootGeneration =
    rootGenerations.length > 0
      ? Math.min(...rootGenerations)
      : Math.min(...tree.members.map((member) => member.effectiveGeneration));
  const defaultCollapsed: string[] = [];
  for (const [key, childIds] of graph.groupChildIds) {
    const firstChild = childIds
      .map((childId) => memberById.get(childId))
      .find((member): member is TreeMemberView => member !== undefined);
    if (!firstChild) continue;
    if (firstChild.effectiveGeneration > rootGeneration + 1) {
      defaultCollapsed.push(key);
    }
  }
  return defaultCollapsed.sort();
}

export function countMembersAffectedByBranchToggle(params: {
  tree: FamilyTreeData;
  collapsedKeys: readonly string[];
  branchKey: string;
  collapsed: boolean;
}): number {
  const { tree, collapsedKeys, branchKey, collapsed } = params;
  const current = computeVisibleMemberIdSet({ tree, collapsedKeys }).size;
  // `collapsed` is the CURRENT state; toggling flips it.
  const nextKeys = collapsed
    ? collapsedKeys.filter((key) => key !== branchKey)
    : [...new Set([...collapsedKeys, branchKey])];
  const next = computeVisibleMemberIdSet({ tree, collapsedKeys: nextKeys }).size;
  return Math.abs(current - next);
}

export function countHiddenByCollapsedBranches(params: {
  tree: FamilyTreeData;
  collapsedKeys: readonly string[];
}): Record<string, number> {
  const { tree, collapsedKeys } = params;
  const graph = buildFoldGraph(tree);
  const memberById = new Map(tree.members.map((member) => [member.memberId, member]));
  const visibleNow = computeVisibleMemberIdSet({ tree, collapsedKeys }).size;
  const badges: Record<string, number> = {};
  for (const key of collapsedKeys) {
    const parentIds = graph.groupParentIds.get(key);
    if (!parentIds) continue;
    const visibleParents = parentIds
      .map((id) => memberById.get(id))
      .filter((member): member is TreeMemberView => member !== undefined)
      .sort((a, b) => a.position.x - b.position.x || a.position.y - b.position.y);
    const representative = visibleParents[0];
    if (!representative) continue;
    const openVisible = computeVisibleMemberIdSet({
      tree,
      collapsedKeys: collapsedKeys.filter((item) => item !== key),
    }).size;
    const hiddenByThis = openVisible - visibleNow;
    if (hiddenByThis > 0) {
      badges[representative.memberId] = (badges[representative.memberId] ?? 0) + hiddenByThis;
    }
  }
  return badges;
}
