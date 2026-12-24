import { RELATIONSHIP_LIMITS, RELATIONSHIP_WARNINGS } from "@/domain/constants/relationships";
import type { RelationshipSubtype } from "@/domain/constants/relationships";

export type GraphRelationshipEdge = {
  id: string;
  kind: "parent_child" | "partner";
  fromMemberId: string;
  toMemberId: string;
  subtype: RelationshipSubtype;
};

function childrenAdjacency(edges: readonly GraphRelationshipEdge[]): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const edge of edges) {
    if (edge.kind !== "parent_child") continue;
    const list = map.get(edge.fromMemberId) ?? [];
    if (!list.includes(edge.toMemberId)) list.push(edge.toMemberId);
    map.set(edge.fromMemberId, list);
  }
  return map;
}

/**
 * Adding parent -> child creates a cycle when the proposed parent is already
 * reachable downward from the proposed child.
 */
export function wouldCreateParentCycle(params: {
  edges: ReadonlyArray<GraphRelationshipEdge>;
  parentId: string;
  childId: string;
  excludingRelationshipId?: string;
}): boolean {
  const { edges, parentId, childId, excludingRelationshipId } = params;
  if (parentId === childId) return true;
  const activeEdges = edges.filter(
    (edge) => edge.kind === "parent_child" && edge.id !== excludingRelationshipId,
  );
  const adjacency = childrenAdjacency(activeEdges);
  const visited = new Set<string>([childId]);
  const queue = [childId];
  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) break;
    for (const next of adjacency.get(current) ?? []) {
      if (next === parentId) return true;
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  return false;
}

export function collectAncestors(
  edges: ReadonlyArray<GraphRelationshipEdge>,
  memberId: string,
  options: { biologicalOnly?: boolean } = {},
): Set<string> {
  const parentsOf = new Map<string, string[]>();
  for (const edge of edges) {
    if (edge.kind !== "parent_child") continue;
    if (options.biologicalOnly && edge.subtype !== "biological") continue;
    const list = parentsOf.get(edge.toMemberId) ?? [];
    if (!list.includes(edge.fromMemberId)) list.push(edge.fromMemberId);
    parentsOf.set(edge.toMemberId, list);
  }

  const ancestors = new Set<string>();
  const queue = [...(parentsOf.get(memberId) ?? [])];
  while (queue.length > 0) {
    const current = queue.shift();
    if (!current || ancestors.has(current)) continue;
    ancestors.add(current);
    for (const parent of parentsOf.get(current) ?? []) {
      if (!ancestors.has(parent)) queue.push(parent);
    }
  }
  return ancestors;
}

/**
 * Partner blood-relative warning uses biological parent edges only; other
 * parent-child subtypes express social/legal relationships without asserting
 * shared ancestry.
 */
export function areBloodRelatives(
  edges: ReadonlyArray<GraphRelationshipEdge>,
  memberAId: string,
  memberBId: string,
): boolean {
  if (memberAId === memberBId) return false;
  const ancestorsA = collectAncestors(edges, memberAId, { biologicalOnly: true });
  const ancestorsB = collectAncestors(edges, memberBId, { biologicalOnly: true });
  if (ancestorsA.has(memberBId) || ancestorsB.has(memberAId)) return true;
  for (const ancestor of ancestorsA) {
    if (ancestorsB.has(ancestor)) return true;
  }
  return false;
}

export function countBiologicalParents(
  edges: ReadonlyArray<GraphRelationshipEdge>,
  childId: string,
  options: { excludingRelationshipId?: string } = {},
): number {
  const parents = new Set<string>();
  for (const edge of edges) {
    if (edge.kind !== "parent_child" || edge.subtype !== "biological") continue;
    if (edge.toMemberId !== childId) continue;
    if (options.excludingRelationshipId && edge.id === options.excludingRelationshipId) continue;
    parents.add(edge.fromMemberId);
  }
  return parents.size;
}

export function collectRelationshipWarnings(params: {
  edges: ReadonlyArray<GraphRelationshipEdge>;
  kind: "parent_child" | "partner";
  fromMemberId: string;
  toMemberId: string;
  subtype: RelationshipSubtype;
  excludingRelationshipId?: string;
}): string[] {
  const { edges, kind, fromMemberId, toMemberId, subtype, excludingRelationshipId } = params;
  const activeEdges = edges.filter((edge) => edge.id !== excludingRelationshipId);
  const warnings: string[] = [];

  if (kind === "parent_child" && subtype === "biological") {
    const existingOtherParents = new Set(
      activeEdges
        .filter(
          (edge) =>
            edge.kind === "parent_child" &&
            edge.subtype === "biological" &&
            edge.toMemberId === toMemberId &&
            edge.fromMemberId !== fromMemberId,
        )
        .map((edge) => edge.fromMemberId),
    );
    // The candidate edge adds this parent; duplicate/self checks happen elsewhere.
    if (existingOtherParents.size + 1 > RELATIONSHIP_LIMITS.maxBiologicalParents) {
      warnings.push(RELATIONSHIP_WARNINGS.moreThanTwoBiologicalParents);
    }
  }

  if (kind === "partner" && areBloodRelatives(activeEdges, fromMemberId, toMemberId)) {
    warnings.push(RELATIONSHIP_WARNINGS.partnerBloodRelative);
  }

  return warnings;
}
