import { getViewportForBounds } from "@xyflow/react";
import type { FamilyTreeData, StoredTreeViewport } from "../types";
import { getTreeRootCenter } from "./get-tree-root-center";
import type { TreeFitPadding } from "./get-tree-fit-padding";

export const TREE_CAMERA_MIN_ZOOM = 0.18;
export const TREE_CAMERA_MAX_ZOOM = 2.2;
export const TREE_CAMERA_MAX_FIT_ZOOM = 1;
export const TREE_NARROW_VIEWPORT_MAX_WIDTH = 767;
export const TREE_NARROW_READABLE_MIN_ZOOM = 0.78;
export const TREE_DESKTOP_READABLE_MIN_ZOOM = 0.52;

/** Cards stay legible on narrow screens; wide trees center on the root instead. */
export function getTreeReadableMinZoom(viewportWidth: number): number {
  return viewportWidth <= TREE_NARROW_VIEWPORT_MAX_WIDTH
    ? TREE_NARROW_READABLE_MIN_ZOOM
    : TREE_DESKTOP_READABLE_MIN_ZOOM;
}

/**
 * Resolves the camera viewport for a branch: fit all visible nodes
 * (`fitView` semantics), then fall back to a root-centered readable zoom when
 * fitting would shrink cards below the device threshold.
 */
export function resolveTreeFitViewport(params: {
  tree: FamilyTreeData;
  canvasSize: { width: number; height: number };
  padding: TreeFitPadding;
  viewportWidth: number;
}): StoredTreeViewport | null {
  const { tree, canvasSize, padding, viewportWidth } = params;
  if (canvasSize.width <= 0 || canvasSize.height <= 0) return null;
  if (tree.members.length === 0) return null;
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
  const bounds = { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
  if (bounds.width <= 0 || bounds.height <= 0) return null;
  const fitted = getViewportForBounds(
    bounds,
    canvasSize.width,
    canvasSize.height,
    TREE_CAMERA_MIN_ZOOM,
    TREE_CAMERA_MAX_FIT_ZOOM,
    padding,
  );
  const minReadableZoom = getTreeReadableMinZoom(viewportWidth);
  if (fitted.zoom >= minReadableZoom) {
    return { x: fitted.x, y: fitted.y, zoom: fitted.zoom };
  }
  const rootCenter = getTreeRootCenter(tree);
  if (!rootCenter) return { x: fitted.x, y: fitted.y, zoom: fitted.zoom };
  return {
    x: canvasSize.width / 2 - rootCenter.x * minReadableZoom,
    y: canvasSize.height / 2 - rootCenter.y * minReadableZoom,
    zoom: minReadableZoom,
  };
}
