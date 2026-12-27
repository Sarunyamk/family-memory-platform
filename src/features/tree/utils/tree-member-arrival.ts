import type {
  FamilyTreeData,
  TreeFoldPosition,
  TreeMemberArrivalIntent,
  TreeMemberDealPlan,
} from "../types";
import {
  TREE_DEAL_BRANCH_LEAD_MS,
  TREE_DEAL_GENERATION_STAGGER_MS,
  TREE_DEAL_SIBLING_STAGGER_MS,
} from "../constants/tree-display";
import { expandTreeFoldsForMember } from "./expand-tree-folds-for-member";
import { saveStoredCollapsedBranchKeys } from "./tree-fold-storage";

const MEMBER_ARRIVAL_STORAGE_PREFIX = "our-roots:tree-member-arrival:";
const DECK_GAP_BELOW_CARDS = 36;

function memberArrivalStorageKey(familyId: string): string {
  return `${MEMBER_ARRIVAL_STORAGE_PREFIX}${familyId}`;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function parseIntent(raw: string | null): TreeMemberArrivalIntent | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const candidate = parsed as Record<string, unknown>;
    if (
      typeof candidate.treeRevision !== "number" ||
      !Number.isFinite(candidate.treeRevision) ||
      !isStringArray(candidate.memberIds)
    ) {
      return null;
    }
    return { treeRevision: candidate.treeRevision, memberIds: [...new Set(candidate.memberIds)] };
  } catch {
    return null;
  }
}

export function readTreeMemberArrival(familyId: string): TreeMemberArrivalIntent | null {
  if (typeof window === "undefined") return null;
  try {
    return parseIntent(window.sessionStorage.getItem(memberArrivalStorageKey(familyId)));
  } catch {
    return null;
  }
}

export function clearTreeMemberArrival(familyId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(memberArrivalStorageKey(familyId));
  } catch {
    // Storage can be unavailable; arrival motion is optional.
  }
}

/** Records a server-confirmed member creation for the next tree visit. */
export function recordTreeMemberArrival(params: {
  familyId: string;
  memberId: string;
  treeRevision: number;
}): void {
  const { familyId, memberId, treeRevision } = params;
  if (typeof window === "undefined") return;
  const existing = readTreeMemberArrival(familyId);
  const memberIds = [...new Set([...(existing?.memberIds ?? []), memberId])];
  try {
    window.sessionStorage.setItem(
      memberArrivalStorageKey(familyId),
      JSON.stringify({ treeRevision, memberIds } satisfies TreeMemberArrivalIntent),
    );
  } catch {
    // Ignore storage failures; the member still appears on the tree without motion.
  }
}

/**
 * Computes where new cards are dealt from (a small deck near the bottom of
 * the visible tree bounds) and their per-generation/sibling stagger delays.
 */
export function buildTreeMemberDealPlan(params: {
  tree: FamilyTreeData;
  memberIds: readonly string[];
}): TreeMemberDealPlan | null {
  const { tree, memberIds } = params;
  const wanted = new Set(memberIds);
  const arriving = tree.members.filter((member) => wanted.has(member.memberId));
  if (arriving.length === 0 || tree.members.length === 0) return null;
  const { cardWidth, cardHeight } = tree.summary.layout;
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const member of tree.members) {
    minX = Math.min(minX, member.position.x);
    minY = Math.min(minY, member.position.y);
    maxX = Math.max(maxX, member.position.x + cardWidth);
    maxY = Math.max(maxY, member.position.y + cardHeight);
  }
  if (!Number.isFinite(minX) || !Number.isFinite(minY)) return null;
  const deckCenter: TreeFoldPosition = { x: (minX + maxX) / 2, y: maxY + DECK_GAP_BELOW_CARDS };
  const start: TreeFoldPosition = {
    x: deckCenter.x - cardWidth / 2,
    y: deckCenter.y - cardHeight / 2,
  };
  const ordered = [...arriving].sort(
    (left, right) =>
      left.effectiveGeneration - right.effectiveGeneration ||
      left.position.x - right.position.x ||
      left.position.y - right.position.y ||
      left.memberId.localeCompare(right.memberId),
  );
  const minGeneration = Math.min(...ordered.map((member) => member.effectiveGeneration));
  const deals: TreeMemberDealPlan["deals"] = [];
  let lastGeneration = Number.NaN;
  let siblingIndex = 0;
  for (const member of ordered) {
    if (member.effectiveGeneration !== lastGeneration) {
      lastGeneration = member.effectiveGeneration;
      siblingIndex = 0;
    }
    const delayMs =
      TREE_DEAL_BRANCH_LEAD_MS +
      Math.max(0, member.effectiveGeneration - minGeneration) * TREE_DEAL_GENERATION_STAGGER_MS +
      siblingIndex * TREE_DEAL_SIBLING_STAGGER_MS;
    deals.push({ memberId: member.memberId, start: { ...start }, delayMs });
    siblingIndex += 1;
  }
  return { deckCenter, deals };
}

/**
 * Applies a pending member arrival marker while resolving the scope's folded
 * keys: expands only branches hiding the new member(s), persists the expanded
 * keys, and consumes the marker exactly once.
 */
export function resolveMemberArrivalFolds(params: {
  familyId: string;
  scopeKey: string;
  tree: FamilyTreeData;
  baseCollapsedKeys: readonly string[];
}): { collapsedKeys: string[]; arrivedMemberIds: string[] } {
  const { familyId, scopeKey, tree, baseCollapsedKeys } = params;
  const base = [...baseCollapsedKeys];
  const intent = readTreeMemberArrival(familyId);
  if (!intent) return { collapsedKeys: base, arrivedMemberIds: [] };
  const presentIds = intent.memberIds.filter((memberId) =>
    tree.members.some((member) => member.memberId === memberId),
  );
  if (scopeKey !== "family" && presentIds.length === 0) {
    return { collapsedKeys: base, arrivedMemberIds: [] };
  }
  clearTreeMemberArrival(familyId);
  if (presentIds.length === 0) return { collapsedKeys: base, arrivedMemberIds: [] };
  const expanded = presentIds.reduce(
    (keys, memberId) => expandTreeFoldsForMember({ tree, collapsedKeys: keys, memberId }),
    base,
  );
  const changed =
    expanded.length !== baseCollapsedKeys.length ||
    expanded.some((key, index) => key !== baseCollapsedKeys[index]);
  if (changed) saveStoredCollapsedBranchKeys(familyId, expanded, scopeKey);
  return { collapsedKeys: expanded, arrivedMemberIds: presentIds };
}
