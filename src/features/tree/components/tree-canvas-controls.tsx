"use client";

import { useReactFlow, useViewport } from "@xyflow/react";
import { Button } from "@/components/ui/button";
import { TREE_CONTENT } from "../constants/tree-content";
import type { FamilyTreeData } from "../types";
import { getTreeFitPadding } from "../utils/get-tree-fit-padding";
import { getTreeRootCenter } from "../utils/get-tree-root-center";
import { getTreeMotionDuration } from "../utils/tree-viewport-storage";

const CONTROL_ICON_CLASS = "size-5";

/** Floating prototype-style round controls with zoom percentage. */
export function TreeCanvasControls({ tree }: { tree: FamilyTreeData }) {
  const instance = useReactFlow();
  const viewport = useViewport();
  const zoomPercent = Math.round((viewport.zoom ?? 1) * 100);

  return (
    <div
      role="group"
      aria-label={TREE_CONTENT.controlsLabel}
      className="pointer-events-auto absolute bottom-3 right-3 z-20 flex items-center gap-1.5 sm:bottom-4 sm:right-4 sm:flex-col"
    >
      <Button
        type="button"
        variant="secondary"
        size="icon"
        className="rounded-full bg-surface shadow-card"
        title={TREE_CONTENT.zoomInLabel}
        aria-label={TREE_CONTENT.zoomInLabel}
        onClick={() => {
          void instance.zoomIn({ duration: getTreeMotionDuration() });
        }}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className={CONTROL_ICON_CLASS}>
          <path
            d="M12 5v14M5 12h14"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      </Button>
      <Button
        type="button"
        variant="secondary"
        size="icon"
        className="rounded-full bg-surface shadow-card"
        title={TREE_CONTENT.zoomOutLabel}
        aria-label={TREE_CONTENT.zoomOutLabel}
        onClick={() => {
          void instance.zoomOut({ duration: getTreeMotionDuration() });
        }}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className={CONTROL_ICON_CLASS}>
          <path
            d="M5 12h14"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      </Button>
      <Button
        type="button"
        variant="secondary"
        size="icon"
        className="rounded-full bg-surface shadow-card"
        title={TREE_CONTENT.fitViewAriaLabel}
        aria-label={TREE_CONTENT.fitViewAriaLabel}
        onClick={() => {
          void instance.fitView({
            padding: getTreeFitPadding(),
            maxZoom: 1,
            duration: getTreeMotionDuration(),
          });
        }}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className={CONTROL_ICON_CLASS}>
          <path
            d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5M4 9l5-5M20 9l-5-5M4 15l5 5M20 15l-5 5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </Button>
      <Button
        type="button"
        variant="secondary"
        size="icon"
        className="rounded-full bg-surface shadow-card"
        title={TREE_CONTENT.goToRootAriaLabel}
        aria-label={TREE_CONTENT.goToRootAriaLabel}
        onClick={() => {
          const center = getTreeRootCenter(tree);
          const navigate = center
            ? () =>
                instance.setCenter(center.x, center.y, {
                  zoom: Math.max(instance.getZoom(), 0.78),
                  duration: getTreeMotionDuration(),
                })
            : () =>
                instance.fitView({
                  padding: getTreeFitPadding(),
                  maxZoom: 1,
                  duration: getTreeMotionDuration(),
                });
          void navigate();
        }}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className={CONTROL_ICON_CLASS}>
          <circle cx="12" cy="8" r="3.2" fill="none" stroke="currentColor" strokeWidth="2" />
          <path
            d="M5 20c.6-4 3.3-6 7-6s6.4 2 7 6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </Button>
      <span
        aria-hidden="true"
        className="our-tree-overlay-pill min-w-11 rounded-md px-1.5 py-0.5 text-center text-meta font-semibold tabular-nums text-ink-2"
      >
        {zoomPercent}%
      </span>
    </div>
  );
}
