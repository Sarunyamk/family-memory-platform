import type { ReactFlowInstance } from "@xyflow/react";
import type { FamilyTreeData, TreeFlowEdge, TreeFlowNode } from "../types";
import { getTreeReadableMinZoom } from "./tree-camera-viewport";
import { getTreeFitPadding } from "./get-tree-fit-padding";
import { getTreeRootCenter } from "./get-tree-root-center";
import {
  getTreeStorageScopeKey,
  readStoredTreeViewport,
  saveStoredTreeViewport,
} from "./tree-viewport-storage";

/**
 * Restores the device viewport when present, otherwise fits the branch and
 * falls back to a readable root-centered zoom on narrow screens instead of
 * shrinking every card below legible size.
 */
export async function applyInitialTreeViewport(params: {
  flow: ReactFlowInstance<TreeFlowNode, TreeFlowEdge>;
  familyId: string;
  tree: FamilyTreeData;
}): Promise<void> {
  const { flow, familyId, tree } = params;
  const scopeKey = getTreeStorageScopeKey(tree.context);
  const storedViewport = readStoredTreeViewport(familyId, scopeKey);
  if (storedViewport) {
    await flow.setViewport(storedViewport);
    return;
  }

  await flow.fitView({ padding: getTreeFitPadding(), maxZoom: 1 });
  const minZoom = getTreeReadableMinZoom(window.innerWidth);
  const fittedZoom = flow.getZoom();
  if (fittedZoom >= minZoom) return;

  const rootCenter = getTreeRootCenter(tree);
  if (!rootCenter) return;
  const zoom = minZoom;
  await flow.setCenter(rootCenter.x, rootCenter.y, { zoom, duration: 0 });
  saveStoredTreeViewport(familyId, { ...rootCenter, zoom }, scopeKey);
}
