"use client";

import { useEffect, useMemo, useState } from "react";
import { joinClassNames } from "@/lib/styles/join-class-names";
import type { TreeFlowNode } from "../types";
import {
  readTreeLayoutPositions,
  saveTreeLayoutPositions,
  selectMorphStartPositions,
  type TreeLayoutPosition,
} from "../utils/tree-layout-morph";

/**
 * Interpolates Family Tree cards between layouts: shared cards start at their
 * previous rendered position for two frames, then move to the new layout with
 * CSS transform transitions (disabled under reduced motion). Also preserves
 * the last layout across client-side branch/root remounts in memory.
 */
export function useTreeLayoutMorph(params: {
  familyId: string;
  nodes: TreeFlowNode[];
  reduceMotion: boolean;
}) {
  const { familyId, nodes, reduceMotion } = params;
  const [morphStarts, setMorphStarts] = useState<Record<string, TreeLayoutPosition>>(() =>
    selectMorphStartPositions(nodes, readTreeLayoutPositions(familyId), reduceMotion),
  );
  const hasMorphStarts = Object.keys(morphStarts).length > 0;

  useEffect(() => {
    saveTreeLayoutPositions(familyId, nodes);
  }, [familyId, nodes]);

  useEffect(() => {
    if (!hasMorphStarts) return;
    let innerFrame = 0;
    const outerFrame = window.requestAnimationFrame(() => {
      innerFrame = window.requestAnimationFrame(() => setMorphStarts({}));
    });
    return () => {
      window.cancelAnimationFrame(outerFrame);
      window.cancelAnimationFrame(innerFrame);
    };
  }, [hasMorphStarts]);

  const displayNodes = useMemo(() => {
    if (!hasMorphStarts) return nodes;
    return nodes.map((node) => {
      const start = morphStarts[node.id];
      return start
        ? {
            ...node,
            position: start,
            className: joinClassNames(node.className, "our-tree-node--morphing"),
          }
        : node;
    });
  }, [nodes, morphStarts, hasMorphStarts]);

  return { displayNodes, hasMorphStarts };
}
