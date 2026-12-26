import {
  TREE_FOLD_GENERATION_STAGGER_MS,
  TREE_FOLD_SIBLING_STAGGER_MS,
} from "../constants/tree-display";
import type {
  FamilyTreeData,
  TreeFoldMotionDescriptor,
  TreeFoldPosition,
  TreeMemberView,
} from "../types";

function copyPosition(position: TreeFoldPosition): TreeFoldPosition {
  return { x: position.x, y: position.y };
}

/**
 * Cards that disappear on collapse converge on the branch anchor (the
 * representative parent card) before being removed by the canvas hook.
 */
export function buildCollapseFoldMotion(params: {
  nonce: number;
  hiddenMembers: readonly Pick<TreeMemberView, "memberId">[];
  anchorPosition: TreeFoldPosition;
}): TreeFoldMotionDescriptor | null {
  const { nonce, hiddenMembers, anchorPosition } = params;
  if (hiddenMembers.length === 0) return null;
  const targets: Record<string, TreeFoldPosition> = {};
  for (const member of hiddenMembers) {
    targets[member.memberId] = copyPosition(anchorPosition);
  }
  return { kind: "collapse", nonce, targets };
}

function findNearestVisibleAnchorPosition(params: {
  tree: FamilyTreeData;
  memberId: string;
  visibleBeforeIds: ReadonlySet<string>;
  memberPositionById: ReadonlyMap<string, TreeFoldPosition>;
}): TreeFoldPosition | null {
  const { tree, memberId, visibleBeforeIds, memberPositionById } = params;
  const parentIdsByChild = new Map<string, string[]>();
  const partnerIdsByMember = new Map<string, string[]>();
  for (const relationship of tree.relationships) {
    if (relationship.kind === "parent_child") {
      const list = parentIdsByChild.get(relationship.toMemberId) ?? [];
      list.push(relationship.fromMemberId);
      parentIdsByChild.set(relationship.toMemberId, list);
    } else {
      for (const [from, to] of [
        [relationship.fromMemberId, relationship.toMemberId],
        [relationship.toMemberId, relationship.fromMemberId],
      ] as const) {
        const list = partnerIdsByMember.get(from) ?? [];
        list.push(to);
        partnerIdsByMember.set(from, list);
      }
    }
  }

  const queue = [memberId];
  const visited = new Set<string>();
  while (queue.length > 0) {
    const current = queue.shift();
    if (!current || visited.has(current)) continue;
    visited.add(current);
    if (current !== memberId && visibleBeforeIds.has(current)) {
      const position = memberPositionById.get(current);
      if (position) return position;
    }
    for (const parentId of parentIdsByChild.get(current) ?? []) queue.push(parentId);
    for (const partnerId of partnerIdsByMember.get(current) ?? []) queue.push(partnerId);
  }
  for (const ancestorId of tree.context.rootMemberIds) {
    if (!visibleBeforeIds.has(ancestorId)) continue;
    const position = memberPositionById.get(ancestorId);
    if (position) return position;
  }
  const firstVisible = tree.members.find((member) => visibleBeforeIds.has(member.memberId));
  return firstVisible ? copyPosition(firstVisible.position) : null;
}

/**
 * Newly revealed cards start from the branch anchor (or nearest previously
 * visible parent) and release toward their final layout positions with a
 * per-generation stagger.
 */
export function buildExpandFoldMotion(params: {
  nonce: number;
  tree: FamilyTreeData;
  revealedMembers: readonly TreeMemberView[];
  visibleBeforeIds: ReadonlySet<string>;
  anchorPosition?: TreeFoldPosition;
}): TreeFoldMotionDescriptor | null {
  const { nonce, tree, revealedMembers, visibleBeforeIds, anchorPosition } = params;
  if (revealedMembers.length === 0) return null;
  const memberPositionById = new Map(
    tree.members.map((member) => [member.memberId, member.position as TreeFoldPosition]),
  );
  const minGeneration = Math.min(...revealedMembers.map((member) => member.effectiveGeneration));
  const ordered = [...revealedMembers].sort(
    (a, b) =>
      a.effectiveGeneration - b.effectiveGeneration ||
      a.position.x - b.position.x ||
      a.position.y - b.position.y ||
      a.memberId.localeCompare(b.memberId),
  );
  const starts: Record<string, TreeFoldPosition> = {};
  const delaysMs: Record<string, number> = {};
  let lastGeneration = Number.NaN;
  let generationIndex = 0;
  for (const member of ordered) {
    const anchor =
      anchorPosition ??
      findNearestVisibleAnchorPosition({
        tree,
        memberId: member.memberId,
        visibleBeforeIds,
        memberPositionById,
      });
    if (!anchor) return null;
    if (member.effectiveGeneration !== lastGeneration) {
      lastGeneration = member.effectiveGeneration;
      generationIndex = 0;
    }
    starts[member.memberId] = copyPosition(anchor);
    delaysMs[member.memberId] =
      Math.max(0, member.effectiveGeneration - minGeneration) * TREE_FOLD_GENERATION_STAGGER_MS +
      generationIndex * TREE_FOLD_SIBLING_STAGGER_MS;
    generationIndex += 1;
  }
  return { kind: "expand", nonce, starts, delaysMs };
}

export function collectMissingMembers(params: {
  before: readonly TreeMemberView[];
  after: readonly TreeMemberView[];
}): TreeMemberView[] {
  const afterIds = new Set(params.after.map((member) => member.memberId));
  return params.before.filter((member) => !afterIds.has(member.memberId));
}

export function collectNewMembers(params: {
  before: readonly TreeMemberView[];
  after: readonly TreeMemberView[];
}): TreeMemberView[] {
  const beforeIds = new Set(params.before.map((member) => member.memberId));
  return params.after.filter((member) => !beforeIds.has(member.memberId));
}
