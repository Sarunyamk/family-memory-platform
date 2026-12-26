export type TreeLayoutPosition = { x: number; y: number };

type PositionedNode = {
  id: string;
  position: TreeLayoutPosition;
};

let lastFamilyId: string | null = null;
let lastPositions: Record<string, TreeLayoutPosition> = {};

export function selectMorphStartPositions(
  nodes: ReadonlyArray<PositionedNode>,
  previous: Readonly<Record<string, TreeLayoutPosition>>,
  reduceMotion: boolean,
): Record<string, TreeLayoutPosition> {
  const prefersReduced =
    reduceMotion ||
    (typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  if (prefersReduced) return {};
  const starts: Record<string, TreeLayoutPosition> = {};
  for (const node of nodes) {
    const previousPosition = previous[node.id];
    if (!previousPosition) continue;
    if (previousPosition.x !== node.position.x || previousPosition.y !== node.position.y) {
      starts[node.id] = previousPosition;
    }
  }
  return starts;
}

/** Last rendered positions survive client-side branch/root remounts (memory only). */
export function readTreeLayoutPositions(familyId: string): Record<string, TreeLayoutPosition> {
  if (lastFamilyId !== familyId) return {};
  return { ...lastPositions };
}

export function saveTreeLayoutPositions(
  familyId: string,
  nodes: ReadonlyArray<PositionedNode>,
): void {
  const next: Record<string, TreeLayoutPosition> = {};
  for (const node of nodes) {
    next[node.id] = { x: node.position.x, y: node.position.y };
  }
  lastFamilyId = familyId;
  lastPositions = next;
}

export function resetTreeLayoutPositions(): void {
  lastFamilyId = null;
  lastPositions = {};
}
