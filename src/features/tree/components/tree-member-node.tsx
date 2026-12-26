"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import { motion } from "motion/react";
import { TREE_CONTENT } from "../constants/tree-content";
import { useTreeCardMotion } from "../hooks/use-tree-card-motion";
import { joinClassNames } from "@/lib/styles/join-class-names";
import type { TreeFlowNode } from "../types";
import { TreeMemberPortrait } from "./tree-member-portrait";

/**
 * Heritage portrait card rendered inside React Flow, aligned with the
 * prototype card/pip/paper styling. Handles are invisible anchors:
 * parent-child edges attach bottom → top, partner edges right → left.
 */
export function TreeMemberNode({ data }: NodeProps<TreeFlowNode>) {
  const motionState = useTreeCardMotion({
    entranceIndex: data.entranceIndex,
    selected: data.isSelected,
  });

  return (
    <motion.div
      className="h-full w-full"
      initial={motionState.outerInitial}
      animate={motionState.outerAnimate}
      transition={motionState.outerTransition}
    >
      <motion.div
        aria-hidden="true"
        className={joinClassNames(
          "our-tree-card flex h-full w-full flex-col p-[5px]",
          data.isSelected && "is-selected",
          data.isRoot && "is-root",
        )}
        style={motionState.tiltStyle}
        animate={motionState.innerAnimate}
        whileHover={motionState.innerWhileHover}
        transition={motionState.innerTransition}
        onPointerMove={motionState.onPointerMove}
        onPointerLeave={motionState.onPointerLeave}
      >
        <Handle
          id="top"
          type="target"
          position={Position.Top}
          isConnectable={false}
          className="our-tree-handle"
        />
        <Handle
          id="left"
          type="target"
          position={Position.Left}
          isConnectable={false}
          className="our-tree-handle"
        />
        <Handle
          id="bottom"
          type="source"
          position={Position.Bottom}
          isConnectable={false}
          className="our-tree-handle"
        />
        <Handle
          id="right"
          type="source"
          position={Position.Right}
          isConnectable={false}
          className="our-tree-handle"
        />
        <div className="relative min-h-0 flex-1">
          <TreeMemberPortrait
            initial={data.initial}
            variant={data.portraitVariant}
            size="card"
            familyId={data.familyId}
            mediaId={data.imageMediaId}
            imageAlt={data.nickname}
            imageVariant="preview"
          />
          <span className="our-tree-card__pip">{data.generationNumeral}</span>
          {data.foldBadgeCount && data.foldBadgeCount > 0 ? (
            <span className="our-tree-card__fold-chip">
              {TREE_CONTENT.foldBadgePrefix} {data.foldBadgeCount} {TREE_CONTENT.foldBadgeSuffix}
            </span>
          ) : null}
          {data.isRoot ? (
            <span className="our-tree-card__root-mark" title={TREE_CONTENT.rootBadgeLabel}>
              ◆
            </span>
          ) : null}
        </div>
        <div className="flex flex-col items-center gap-0.5 px-1 pb-0.5 pt-1.5 text-center">
          <p className="max-w-full truncate font-serif text-[17px] font-bold leading-tight text-foreground">
            {data.nickname}
          </p>
          <p className="our-tree-card__details flex max-w-full items-center gap-1 text-meta leading-tight text-ink-2">
            {data.isDeceased ? (
              <span className="our-tree-card__memorial" aria-hidden="true">
                ✦
              </span>
            ) : null}
            <span className="truncate">{data.lifeYearsLabel}</span>
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}
