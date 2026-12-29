"use client";

import { useMemo, type CSSProperties } from "react";
import { ViewportPortal } from "@xyflow/react";
import type { FamilyTreeData } from "../types";
import { buildLivingTreeGenerations } from "../utils/build-living-tree-generations";

export type LivingTreeLayerProps = {
  tree: FamilyTreeData;
  ambientPaused?: boolean;
};

/**
 * Full-viewport SVG layer behind React Flow relationships and cards.
 * Relationship branches/leaves/hearts render inside their React Flow edges, so
 * this layer only carries the subtle Living Tree generation guide rules.
 */
export function LivingTreeLayer({ tree, ambientPaused = false }: LivingTreeLayerProps) {
  const model = useMemo(() => buildLivingTreeGenerations(tree), [tree]);

  return (
    <ViewportPortal>
      <div
        className="our-living-tree"
        data-living-tree="true"
        data-living-ambient-paused={ambientPaused ? "true" : "false"}
        style={{ width: model.width, height: model.height }}
      >
        <svg
          aria-hidden="true"
          focusable="false"
          className="our-living-tree__svg"
          width={model.width}
          height={model.height}
          viewBox={`0 0 ${model.width} ${model.height}`}
        >
          <g className="our-living-tree__generation-rules">
            {model.generations
              .filter((generation) => generation.rowIndex > 0)
              .map((generation) => (
                <line
                  key={generation.generation}
                  x1={0}
                  x2={model.width}
                  y1={generation.minY - 34}
                  y2={generation.minY - 34}
                  style={
                    {
                      "--rule-delay": `${generation.rowIndex * 110}ms`,
                    } as CSSProperties
                  }
                />
              ))}
          </g>
        </svg>
      </div>
    </ViewportPortal>
  );
}
