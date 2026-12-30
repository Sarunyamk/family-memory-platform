import type { BoardObjectView } from "../types";

export function compareBoardObjectsByLayer(a: BoardObjectView, b: BoardObjectView): number {
  if (a.layer !== b.layer) return a.layer - b.layer;
  const createdAt = a.createdAt.localeCompare(b.createdAt);
  if (createdAt !== 0) return createdAt;
  return a.objectId.localeCompare(b.objectId);
}

export function sortBoardObjectsByLayer(objects: readonly BoardObjectView[]): BoardObjectView[] {
  return [...objects].sort(compareBoardObjectsByLayer);
}

export function buildBoardObjectLayerIndices(
  objects: readonly BoardObjectView[],
): ReadonlyMap<string, number> {
  const indices = new Map<string, number>();
  sortBoardObjectsByLayer(objects).forEach((object, index) => {
    indices.set(object.objectId, index + 1);
  });
  return indices;
}
