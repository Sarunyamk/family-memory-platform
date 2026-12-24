"use client";

import { BaseEdge, type EdgeProps } from "@xyflow/react";
import type { TreeFlowEdge } from "../types";

/**
 * Clean family-tree connector renderer. Geometry is computed by
 * `buildTreeFlowModel`: partner lines connect couples, sibling stems/buses
 * branch from the partner line midpoint, and child branches carry subtype dash
 * patterns plus an arrowhead. No text labels are drawn on the canvas.
 */
export function TreeRelationshipEdge({ id, data, markerEnd }: EdgeProps<TreeFlowEdge>) {
  const tone = data?.tone ?? "trunk";
  const segments = data?.segments ?? [];
  const stroke = tone === "partner" ? "var(--or-accent)" : "var(--or-gold)";
  const strokeWidth = tone === "trunk" ? 1.8 : tone === "partner" ? 2 : 2.2;

  return (
    <>
      {segments.map((segment, index) => (
        <BaseEdge
          key={`${id}-${index}`}
          id={`${id}-${index}`}
          path={segment.path}
          markerEnd={tone === "parent" ? markerEnd : undefined}
          style={{
            stroke,
            strokeWidth,
            strokeDasharray: segment.dash,
            strokeLinecap: "round",
            strokeLinejoin: "round",
            fill: "none",
          }}
        />
      ))}
    </>
  );
}
