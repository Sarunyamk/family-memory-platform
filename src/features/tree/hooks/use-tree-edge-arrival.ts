"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import {
  TREE_EDGE_ARRIVAL_BUFFER_MS,
  TREE_EDGE_DRAW_DURATION_MS,
  TREE_EDGE_FADE_DURATION_MS,
} from "../constants/tree-display";
import type { TreeEdgeSnapshot, TreeFlowEdge } from "../types";
import {
  clearTreeEdgeArrival,
  computeTreeEdgeArrivalMotion,
  readTreeEdgeArrival,
  readTreeEdgeSnapshot,
  saveTreeEdgeSnapshot,
} from "../utils/tree-edge-arrival";
import { getTreeMotionDuration } from "../utils/tree-viewport-storage";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const EMPTY_IDS: readonly string[] = [];
const EMPTY_EDGES: readonly TreeEdgeSnapshot[] = [];
let arrivalSequence = 0;

type TreeEdgeArrivalState = {
  key: string;
  nonce: number;
  drawEdgeIds: string[];
  fadeEdges: TreeEdgeSnapshot[];
};

/**
 * Consumes a pending cross-route relationship arrival marker on the tree:
 * - reads the previous edge snapshot before saving the new one;
 * - computes only edges touched by the added/removed relationship ids;
 * - clears the marker once consumed; reduced motion skips motion entirely;
 * - times out transient draw/fade state so base edges return to static.
 */
export function useTreeEdgeArrival(params: {
  familyId: string;
  scopeKey: string;
  treeRevision: number;
  edges: TreeFlowEdge[];
  reduceMotion: boolean;
}): { drawEdgeIds: readonly string[]; fadeEdges: readonly TreeEdgeSnapshot[]; active: boolean } {
  const { familyId, scopeKey, treeRevision, edges, reduceMotion } = params;
  const identityKey = `${familyId}:${scopeKey}:${treeRevision}`;
  const [arrival, setArrival] = useState<TreeEdgeArrivalState | null>(null);

  useIsomorphicLayoutEffect(() => {
    const motionEnabled = !reduceMotion && getTreeMotionDuration() > 0;
    const intent = readTreeEdgeArrival(familyId);
    if (intent) {
      const previousEdges = readTreeEdgeSnapshot(familyId, scopeKey) ?? [];
      const motion = computeTreeEdgeArrivalMotion({ previousEdges, nextEdges: edges, intent });
      clearTreeEdgeArrival(familyId);
      if (motionEnabled && (motion.drawEdgeIds.length > 0 || motion.fadeEdges.length > 0)) {
        arrivalSequence += 1;
        setArrival({
          key: identityKey,
          nonce: arrivalSequence,
          drawEdgeIds: motion.drawEdgeIds,
          fadeEdges: motion.fadeEdges,
        });
      }
    }
    saveTreeEdgeSnapshot(familyId, scopeKey, edges);
    setArrival((current) => {
      if (!current) return current;
      if (current.key !== identityKey) return null;
      if (!motionEnabled) return null;
      return current;
    });
  }, [familyId, scopeKey, identityKey, edges, reduceMotion]);

  const activeArrival = arrival && arrival.key === identityKey ? arrival : null;
  const arrivalNonce = activeArrival?.nonce ?? null;

  useEffect(() => {
    if (arrivalNonce === null) return;
    const timer = window.setTimeout(
      () => {
        setArrival((current) => (current && current.nonce === arrivalNonce ? null : current));
      },
      Math.max(TREE_EDGE_DRAW_DURATION_MS, TREE_EDGE_FADE_DURATION_MS) +
        TREE_EDGE_ARRIVAL_BUFFER_MS,
    );
    return () => window.clearTimeout(timer);
  }, [arrivalNonce]);

  return {
    drawEdgeIds: activeArrival?.drawEdgeIds ?? EMPTY_IDS,
    fadeEdges: activeArrival?.fadeEdges ?? EMPTY_EDGES,
    active: activeArrival !== null,
  };
}
