"use client";

import type { CSSProperties } from "react";
import type { EdgeProps } from "@xyflow/react";
import { joinClassNames } from "@/lib/styles/join-class-names";
import type { TreeFlowEdge, TreeLivingLeaf } from "../types";

const LEAF_PATH = "M0 0 C9 -18 30 -21 38 -8 C26 6 11 9 0 0 Z";
const LEAF_VEIN_PATH = "M1 0 Q17 -5 34 -8";
const HEART_PATH = "M0 6 C-2 4 -7 1 -7 -2.5 C-7 -7 -2 -7 0 -3.2 C2 -7 7 -7 7 -2.5 C7 1 2 4 0 6 Z";
const BROKEN_HEART_LEFT =
  "M0 5.4 C-1.7 3.8 -5.6 1.3 -5.6 -1.8 C-5.6 -5 -2.8 -5.7 -0.9 -3.8 L0.4 -1.8 L-1.1 -0.1 L0.1 1.6 L-0.7 3 Z";
const BROKEN_HEART_RIGHT =
  "M0 5.4 C1.7 3.8 5.6 1.3 5.6 -1.8 C5.6 -5 2.8 -5.7 0.9 -3.8 L-0.4 -1.8 L1.1 -0.1 L-0.1 1.6 L0.7 3 Z";

function leafStyle(leaf: TreeLivingLeaf): CSSProperties {
  return {
    "--leaf-delay": `${leaf.delayMs}ms`,
  } as CSSProperties;
}

/**
 * Organic relationship edge renderer:
 * - each segment is a cubic-bezier branch that draws itself on entry/replay;
 * - leaves pop and sway along the branch;
 * - partner edges carry a heart (คู่ครอง) or broken heart (อดีตคู่);
 * - arrival/fold draw motion and highlight/dim state remain compatible with
 *   the existing React Flow edge-arrival machinery.
 */
export function TreeRelationshipEdge({ id, data }: EdgeProps<TreeFlowEdge>) {
  const tone = data?.tone ?? "parent";
  const segments = data?.segments ?? [];
  const leaves = data?.leaves ?? [];
  const heart = data?.heart ?? null;
  const highlighted = Boolean(data?.highlighted);
  const dimmed = Boolean(data?.dimmed);
  const drawing = data?.motion === "draw";
  const arriving = Boolean(data?.arriving);
  const baseStrokeWidth = data?.strokeWidth ?? (tone === "trunk" ? 6 : 5);
  const strokeWidth = highlighted ? baseStrokeWidth + 1.4 : baseStrokeWidth;
  const branchStyle = {
    "--branch-delay": `${data?.branchDelayMs ?? 0}ms`,
    "--branch-duration": `${data?.branchDurationMs ?? 640}ms`,
  } as CSSProperties;
  const innerKey = `${data?.replayKey ?? ""}:${arriving ? `arrive-${data?.arrivalKey ?? 0}` : "base"}`;

  return (
    <g
      className={joinClassNames(
        "our-tree-edge",
        highlighted && "is-highlighted",
        dimmed && "is-dimmed",
        drawing && "our-tree-edge--draw",
        arriving && "is-arriving",
      )}
      data-edge-highlight={highlighted ? "active" : dimmed ? "dimmed" : undefined}
      data-edge-arrival={drawing ? "draw" : undefined}
      data-edge-id={id}
    >
      <g key={innerKey} className="our-tree-edge__inner">
        <g className="our-tree-edge__base">
          {segments.map((segment, index) => (
            <path
              key={`${id}-${index}`}
              d={segment.path}
              className="our-living-branch__path"
              pathLength={1}
              fill="none"
              strokeWidth={strokeWidth}
              style={branchStyle}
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
                strokeWidth={strokeWidth}
                aria-hidden="true"
              />
            ))
          : null}
        <g className="our-tree-edge__leaves">
          {leaves.map((leaf) => (
            <g
              key={leaf.id}
              transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.angle}) scale(${leaf.scale})`}
              data-living-leaf={leaf.id}
              data-leaf-tone={leaf.tone}
            >
              <g className="our-living-leaf__pop" style={leafStyle(leaf)}>
                <g
                  className="our-living-leaf__sway"
                  style={
                    {
                      "--leaf-sway-delay": `${leaf.swayDelayMs}ms`,
                      "--leaf-sway-duration": `${leaf.swayDurationMs}ms`,
                    } as CSSProperties
                  }
                >
                  <path
                    className={`our-living-leaf__blade our-living-leaf__blade--tone-${leaf.tone}`}
                    d={LEAF_PATH}
                  />
                  <path className="our-living-leaf__vein" d={LEAF_VEIN_PATH} />
                </g>
              </g>
            </g>
          ))}
        </g>
        {heart ? (
          <g transform={`translate(${heart.x} ${heart.y})`}>
            <g
              className={joinClassNames(
                "our-living-heart",
                heart.kind === "former" && "our-living-heart--former",
              )}
              style={{ "--heart-delay": `${heart.delayMs}ms` } as CSSProperties}
              data-living-heart={id}
              data-living-heart-kind={heart.kind}
            >
              <circle className="our-living-heart__badge" r={12} />
              {heart.kind === "former" ? (
                <>
                  <g transform="translate(-1.6 0) rotate(-15)">
                    <path
                      className="our-living-heart__icon our-living-heart__icon--broken"
                      d={BROKEN_HEART_LEFT}
                    />
                  </g>
                  <g transform="translate(1.6 0) rotate(15)">
                    <path
                      className="our-living-heart__icon our-living-heart__icon--broken"
                      d={BROKEN_HEART_RIGHT}
                    />
                  </g>
                </>
              ) : (
                <path className="our-living-heart__icon" d={HEART_PATH} />
              )}
            </g>
          </g>
        ) : null}
      </g>
    </g>
  );
}
