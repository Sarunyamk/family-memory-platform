"use client";

import { ViewportPortal } from "@xyflow/react";
import type { TreeFoldPosition } from "../types";

/** Small card-back deck stack shown in flow coordinates while new cards deal. */
export function TreeCardDeck({ center }: { center: TreeFoldPosition | null }) {
  return center ? (
    <ViewportPortal>
      <div
        className="our-tree-deck"
        data-tree-card-deck="active"
        aria-hidden="true"
        style={{ transform: `translate(${center.x}px, ${center.y}px)` }}
      >
        <span className="our-tree-deck__card" />
        <span className="our-tree-deck__card" />
        <span className="our-tree-deck__card" />
        <span className="our-tree-deck__card" />
      </div>
    </ViewportPortal>
  ) : null;
}
