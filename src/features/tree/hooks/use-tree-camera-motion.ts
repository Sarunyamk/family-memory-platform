"use client";

import { useEffect, useLayoutEffect, useState, type RefObject } from "react";
import { useReactFlow } from "@xyflow/react";
import type { FamilyTreeData, TreeFlowEdge, TreeFlowNode } from "../types";
import { getTreeFitPadding } from "../utils/get-tree-fit-padding";
import { resolveTreeFitViewport } from "../utils/tree-camera-viewport";
import {
  getTreeMotionDuration,
  getTreeStorageScopeKey,
  readStoredTreeViewport,
  saveStoredTreeViewport,
} from "../utils/tree-viewport-storage";

const TREE_CAMERA_MOTION_BUFFER_MS = 120;
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

type TreeCameraMode = "scope" | "revision";

type TreeCameraRequest = {
  nonce: number;
  mode: TreeCameraMode;
  tree: FamilyTreeData;
};

type TreeCameraSeen = {
  scopeKey: string;
  revision: number;
  nonce: number;
};

/**
 * Animates the React Flow camera when the branch context or tree revision
 * changes while the canvas stays mounted:
 * - scope change (group switch): stored viewport for that scope, else fit/readable root view;
 * - revision change (root save/refresh): fit/readable root view for the new layout.
 * While a camera transition runs, culling stays disabled in `TreeCanvas` so
 * shared cards keep their DOM nodes and glide instead of remounting late.
 * Reduced motion applies the target viewport immediately.
 */
export function useTreeCameraMotion(params: {
  tree: FamilyTreeData;
  canvasRef: RefObject<HTMLDivElement | null>;
  reduceMotion: boolean;
}): { cameraMotionActive: boolean } {
  const { tree, canvasRef, reduceMotion } = params;
  const instance = useReactFlow<TreeFlowNode, TreeFlowEdge>();
  const scopeKey = getTreeStorageScopeKey(tree.context);
  const [seen, setSeen] = useState<TreeCameraSeen>({
    scopeKey,
    revision: tree.treeRevision,
    nonce: 0,
  });
  const [request, setRequest] = useState<TreeCameraRequest | null>(null);
  const [activeRequestNonce, setActiveRequestNonce] = useState<number | null>(null);
  const cameraMotionEnabled = !reduceMotion && getTreeMotionDuration() > 0;

  if (seen.scopeKey !== scopeKey || seen.revision !== tree.treeRevision) {
    const nonce = seen.nonce + 1;
    const mode: TreeCameraMode = seen.scopeKey !== scopeKey ? "scope" : "revision";
    setSeen({ scopeKey, revision: tree.treeRevision, nonce });
    setRequest({ nonce, mode, tree });
    setActiveRequestNonce(cameraMotionEnabled ? nonce : null);
  }

  useIsomorphicLayoutEffect(() => {
    if (!request) return;
    const duration = reduceMotion ? 0 : getTreeMotionDuration();
    const requestScopeKey = getTreeStorageScopeKey(request.tree.context);
    const storedViewport =
      request.mode === "scope"
        ? readStoredTreeViewport(request.tree.familyId, requestScopeKey)
        : null;
    const rect = canvasRef.current?.getBoundingClientRect() ?? null;
    const canvasSize =
      rect && rect.width > 0 && rect.height > 0 ? { width: rect.width, height: rect.height } : null;
    const viewport =
      storedViewport ??
      (canvasSize
        ? resolveTreeFitViewport({
            tree: request.tree,
            canvasSize,
            padding: getTreeFitPadding(),
            viewportWidth: typeof window === "undefined" ? 1280 : window.innerWidth,
          })
        : null);
    let cancelled = false;
    if (viewport) {
      void instance.setViewport(viewport, { duration }).then((applied) => {
        if (!cancelled && applied) {
          saveStoredTreeViewport(request.tree.familyId, viewport, requestScopeKey);
        }
      });
    } else {
      void instance.fitView({
        padding: getTreeFitPadding(),
        maxZoom: 1,
        duration,
      });
    }
    const timer = window.setTimeout(() => {
      setActiveRequestNonce((current) => (current === request.nonce ? null : current));
    }, duration + TREE_CAMERA_MOTION_BUFFER_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [canvasRef, instance, reduceMotion, request]);

  return {
    cameraMotionActive: activeRequestNonce !== null && activeRequestNonce === request?.nonce,
  };
}
