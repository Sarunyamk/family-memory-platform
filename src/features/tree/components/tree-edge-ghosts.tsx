"use client";

import { ViewportPortal } from "@xyflow/react";
import type { TreeEdgeSnapshot } from "../types";

/**
 * Renders fading ghosts of removed relationship edges in flow coordinates so
 * the old connector stays visually anchored while cards may already re-layout.
 */
export function TreeEdgeGhosts({ edges }: { edges: readonly TreeEdgeSnapshot[] }) {
  return edges.length > 0 ? (
    <ViewportPortal>
      <svg className="our-tree-edge-ghosts" aria-hidden="true" data-tree-edge-ghosts="true">
        {edges.flatMap((edge) =>
          edge.segments.map((segment, index) => (
            <path
              key={`${edge.id}-${index}`}
              d={segment.path}
              className="our-tree-edge-ghost-path"
              data-edge-arrival="fade"
              data-edge-id={edge.id}
              fill="none"
              strokeWidth={edge.tone === "trunk" ? 6 : 5}
              strokeDasharray={segment.dash}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )),
        )}
      </svg>
    </ViewportPortal>
  ) : null;
}
