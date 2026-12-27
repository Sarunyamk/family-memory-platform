"use client";

import { BaseEdge, type EdgeProps } from "@xyflow/react";
import { joinClassNames } from "@/lib/styles/join-class-names";
import type { TreeFlowEdge } from "../types";

/**
 * Clean family-tree connector renderer. Geometry is computed by
 * `buildTreeFlowModel`: partner lines connect couples, sibling stems/buses
 * branch from the partner line midpoint, and child branches carry subtype dash
 * patterns plus an arrowhead. No text labels are drawn on the canvas.
 * Edges directly tied to the selected member are highlighted while the rest
 * dim softly (reduced motion keeps the static highlight without transition).
 * Newly arrived edges draw along their path before the final dashed edge shows.
 */
export function TreeRelationshipEdge({ id, data, markerEnd }: EdgeProps<TreeFlowEdge>) {
  const tone = data?.tone ?? "trunk";
  const segments = data?.segments ?? [];
  const highlighted = Boolean(data?.highlighted);
  const dimmed = Boolean(data?.dimmed);
  const drawing = data?.motion === "draw";
  const stroke = tone === "partner" ? "var(--or-accent)" : "var(--or-gold)";
  const baseStrokeWidth = tone === "trunk" ? 1.8 : tone === "partner" ? 2 : 2.2;
  const strokeWidth = highlighted ? baseStrokeWidth + 0.8 : baseStrokeWidth;

  return (
    <g
      className={joinClassNames(
        "our-tree-edge",
        highlighted && "is-highlighted",
        dimmed && "is-dimmed",
        drawing && "our-tree-edge--draw",
      )}
      data-edge-highlight={highlighted ? "active" : dimmed ? "dimmed" : undefined}
      data-edge-arrival={drawing ? "draw" : undefined}
      data-edge-id={id}
    >
      <g className="our-tree-edge__base">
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
      </g>
      {drawing
        ? segments.map((segment, index) => (
            <path
              key={`${id}-draw-${index}`}
              d={segment.path}
              className="our-tree-edge__draw-path"
              data-edge-arrival="draw"
              data-edge-id={id}
              pathLength={1}
              fill="none"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            />
          ))
        : null}
    </g>
  );
}
