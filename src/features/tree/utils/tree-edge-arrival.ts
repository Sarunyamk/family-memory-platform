import type {
  TreeEdgeArrivalIntent,
  TreeEdgeSnapshot,
  TreeFlowEdge,
  TreeRelationshipEdgeData,
} from "../types";

const ARRIVAL_STORAGE_PREFIX = "our-roots:tree-edge-arrival:";
const SNAPSHOT_STORAGE_PREFIX = "our-roots:tree-edge-snapshot:";

const EMPTY_MOTION = { drawEdgeIds: [] as string[], fadeEdges: [] as TreeEdgeSnapshot[] };

type StoredEdgeSegment = { path: string; dash?: string };

function arrivalStorageKey(familyId: string): string {
  return `${ARRIVAL_STORAGE_PREFIX}${familyId}`;
}

function snapshotStorageKey(familyId: string, scopeKey: string): string {
  return `${SNAPSHOT_STORAGE_PREFIX}${familyId}:${scopeKey}`;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function parseIntent(raw: string | null): TreeEdgeArrivalIntent | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const candidate = parsed as Record<string, unknown>;
    if (
      typeof candidate.treeRevision !== "number" ||
      !Number.isFinite(candidate.treeRevision) ||
      !isStringArray(candidate.addedRelationshipIds) ||
      !isStringArray(candidate.removedRelationshipIds)
    ) {
      return null;
    }
    return {
      treeRevision: candidate.treeRevision,
      addedRelationshipIds: candidate.addedRelationshipIds,
      removedRelationshipIds: candidate.removedRelationshipIds,
    };
  } catch {
    return null;
  }
}

/** Reads the pending relationship arrival marker for one Family (session only). */
export function readTreeEdgeArrival(familyId: string): TreeEdgeArrivalIntent | null {
  if (typeof window === "undefined") return null;
  try {
    return parseIntent(window.sessionStorage.getItem(arrivalStorageKey(familyId)));
  } catch {
    return null;
  }
}

function writeTreeEdgeArrival(familyId: string, intent: TreeEdgeArrivalIntent | null): void {
  if (typeof window === "undefined") return;
  try {
    const key = arrivalStorageKey(familyId);
    if (!intent) {
      window.sessionStorage.removeItem(key);
      return;
    }
    window.sessionStorage.setItem(
      key,
      JSON.stringify({
        treeRevision: intent.treeRevision,
        addedRelationshipIds: intent.addedRelationshipIds,
        removedRelationshipIds: intent.removedRelationshipIds,
      }),
    );
  } catch {
    // Storage can be unavailable in private/locked contexts; motion is optional.
  }
}

export function clearTreeEdgeArrival(familyId: string): void {
  writeTreeEdgeArrival(familyId, null);
}

/**
 * Records a committed relationship mutation so the next tree view can draw
 * new/restored edges and fade removed edges without replaying the whole tree.
 * Sequential mutations accumulate until the tree consumes the marker.
 */
export function recordTreeEdgeArrival(params: {
  familyId: string;
  relationshipId: string;
  action: "added" | "removed";
  treeRevision: number;
}): void {
  const { familyId, relationshipId, action, treeRevision } = params;
  const existing = readTreeEdgeArrival(familyId);
  const added = new Set(existing?.addedRelationshipIds ?? []);
  const removed = new Set(existing?.removedRelationshipIds ?? []);
  if (action === "added") {
    removed.delete(relationshipId);
    added.add(relationshipId);
  } else {
    added.delete(relationshipId);
    removed.add(relationshipId);
  }
  if (added.size === 0 && removed.size === 0) {
    clearTreeEdgeArrival(familyId);
    return;
  }
  writeTreeEdgeArrival(familyId, {
    treeRevision,
    addedRelationshipIds: [...added],
    removedRelationshipIds: [...removed],
  });
}

function isTone(value: unknown): value is TreeEdgeSnapshot["tone"] {
  return value === "parent" || value === "partner" || value === "trunk";
}

function parseSegments(value: unknown): StoredEdgeSegment[] | null {
  if (!Array.isArray(value)) return null;
  const segments: StoredEdgeSegment[] = [];
  for (const item of value) {
    if (typeof item !== "object" || item === null) return null;
    const segment = item as Record<string, unknown>;
    if (typeof segment.path !== "string") return null;
    if (segment.dash !== undefined && typeof segment.dash !== "string") return null;
    segments.push(
      segment.dash === undefined
        ? { path: segment.path }
        : { path: segment.path, dash: segment.dash },
    );
  }
  return segments;
}

function parseSnapshot(raw: string | null): TreeEdgeSnapshot[] | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const edges: TreeEdgeSnapshot[] = [];
    for (const item of parsed) {
      if (typeof item !== "object" || item === null) continue;
      const candidate = item as Record<string, unknown>;
      if (typeof candidate.id !== "string" || !isTone(candidate.tone)) continue;
      const segments = parseSegments(candidate.segments);
      const relationshipIds = candidate.relationshipIds;
      if (!segments || !isStringArray(relationshipIds)) continue;
      edges.push({ id: candidate.id, tone: candidate.tone, segments, relationshipIds });
    }
    return edges;
  } catch {
    return null;
  }
}

/** Reads the last rendered edge geometry for a Family/scope (session only). */
export function readTreeEdgeSnapshot(
  familyId: string,
  scopeKey: string,
): TreeEdgeSnapshot[] | null {
  if (typeof window === "undefined") return null;
  try {
    return parseSnapshot(window.sessionStorage.getItem(snapshotStorageKey(familyId, scopeKey)));
  } catch {
    return null;
  }
}

/** Stores compact edge geometry (paths + relationship ids) for the next arrival diff. */
export function saveTreeEdgeSnapshot(
  familyId: string,
  scopeKey: string,
  edges: readonly TreeFlowEdge[],
): void {
  if (typeof window === "undefined") return;
  const snapshot: TreeEdgeSnapshot[] = [];
  for (const edge of edges) {
    const data: TreeRelationshipEdgeData | undefined = edge.data;
    if (!data || data.segments.length === 0) continue;
    snapshot.push({
      id: edge.id,
      tone: data.tone,
      segments: data.segments.map((segment) =>
        segment.dash === undefined
          ? { path: segment.path }
          : { path: segment.path, dash: segment.dash },
      ),
      relationshipIds: [...data.relationshipIds],
    });
  }
  try {
    window.sessionStorage.setItem(snapshotStorageKey(familyId, scopeKey), JSON.stringify(snapshot));
  } catch {
    // Storage can be unavailable; arrival falls back to added-edge drawing only.
  }
}

function segmentsEqual(
  left: readonly StoredEdgeSegment[],
  right: readonly StoredEdgeSegment[],
): boolean {
  if (left.length !== right.length) return false;
  return left.every(
    (segment, index) =>
      segment.path === right[index]?.path && (segment.dash ?? "") === (right[index]?.dash ?? ""),
  );
}

/**
 * Classifies only edges touched by the recorded relationship mutation:
 * - added relationships draw their new edge(s) and changed parent lines;
 * - removed relationships fade their previous geometry and draw changed replacements.
 * Unrelated edges stay static so the whole tree is never replayed.
 */
export function computeTreeEdgeArrivalMotion(params: {
  previousEdges: readonly TreeEdgeSnapshot[];
  nextEdges: readonly TreeFlowEdge[];
  intent: TreeEdgeArrivalIntent | null;
}): { drawEdgeIds: string[]; fadeEdges: TreeEdgeSnapshot[] } {
  const { previousEdges, nextEdges, intent } = params;
  if (!intent) return EMPTY_MOTION;
  const added = new Set(intent.addedRelationshipIds);
  const removed = new Set(intent.removedRelationshipIds);
  if (added.size === 0 && removed.size === 0) return EMPTY_MOTION;

  const previousById = new Map(previousEdges.map((edge) => [edge.id, edge]));
  const nextById = new Map(nextEdges.map((edge) => [edge.id, edge]));
  const drawEdgeIds: string[] = [];

  for (const edge of nextEdges) {
    const data = edge.data;
    if (!data) continue;
    const relationshipIds = data.relationshipIds ?? [];
    const addedAffected = relationshipIds.some((id) => added.has(id));
    const previous = previousById.get(edge.id);
    const changedFromRemoval =
      previous !== undefined &&
      previous.relationshipIds.some((id) => removed.has(id)) &&
      !segmentsEqual(previous.segments, data.segments);
    if (addedAffected || changedFromRemoval) drawEdgeIds.push(edge.id);
  }

  const fadeEdges: TreeEdgeSnapshot[] = [];
  for (const previous of previousEdges) {
    const nextEdge = nextById.get(previous.id);
    const nextSegments = nextEdge?.data?.segments ?? [];
    const nextRelationshipIds = nextEdge?.data?.relationshipIds ?? [];
    const removedAffected = previous.relationshipIds.some((id) => removed.has(id));
    const addedChangedNext =
      nextRelationshipIds.some((id) => added.has(id)) &&
      (nextEdge === undefined || !segmentsEqual(previous.segments, nextSegments));
    if (!removedAffected && !addedChangedNext) continue;
    if (nextEdge && segmentsEqual(previous.segments, nextSegments)) continue;
    fadeEdges.push(previous);
  }

  return { drawEdgeIds, fadeEdges };
}

/** Marks only the arrived edges with transient draw motion for `TreeRelationshipEdge`. */
export function applyTreeEdgeArrivalDraw(
  edges: TreeFlowEdge[],
  drawEdgeIds: readonly string[],
): TreeFlowEdge[] {
  if (drawEdgeIds.length === 0) return edges;
  const ids = new Set(drawEdgeIds);
  return edges.map((edge) =>
    ids.has(edge.id) && edge.data ? { ...edge, data: { ...edge.data, motion: "draw" } } : edge,
  );
}

/**
 * Fold expansion line growth: edges that appear or change geometry when a
 * branch unfolds grow from their source, while unchanged edges stay static.
 */
export function computeTreeFoldEdgeGrowthEdgeIds(params: {
  previousEdges: readonly TreeEdgeSnapshot[];
  nextEdges: readonly TreeFlowEdge[];
}): string[] {
  const { previousEdges, nextEdges } = params;
  const previousById = new Map(previousEdges.map((edge) => [edge.id, edge]));
  const growthIds: string[] = [];
  for (const edge of nextEdges) {
    const data = edge.data;
    if (!data || data.segments.length === 0) continue;
    const previous = previousById.get(edge.id);
    if (!previous || !segmentsEqual(previous.segments, data.segments)) {
      growthIds.push(edge.id);
    }
  }
  return growthIds;
}
