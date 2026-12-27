"use client";

import { useEffect, useMemo, useState } from "react";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { TREE_MOTION_DURATION_MS } from "../constants/tree-display";
import type { TreeFlowNode, TreeFoldMotionDescriptor, TreeFoldPosition } from "../types";

type FoldEnterState = {
  starts: Record<string, TreeFoldPosition>;
  delaysMs: Record<string, number>;
  moved: boolean;
};

type TreeFoldMotionState = {
  nonce: number;
  ghosts: TreeFlowNode[];
  enter: FoldEnterState | null;
};

const INITIAL_STATE: TreeFoldMotionState = { nonce: 0, ghosts: [], enter: null };

/**
 * Animates fold/unfold without touching server layout:
 * - collapse: hidden cards remain as short-lived ghost nodes that glide toward
 *   the branch anchor and scale/fade before unmounting;
 * - expand: newly revealed cards mount at the branch anchor/nearest visible
 *   parent, then glide to their layout positions with per-generation delay;
 * - reduced motion: no ghosts/starts; changes are immediate.
 */
export function useTreeFoldMotion(params: {
  nodes: TreeFlowNode[];
  foldMotion: TreeFoldMotionDescriptor | null;
  reduceMotion: boolean;
}) {
  const { nodes, foldMotion, reduceMotion } = params;
  const [state, setState] = useState<TreeFoldMotionState>(INITIAL_STATE);
  const [previousNodes, setPreviousNodes] = useState<TreeFlowNode[]>([]);

  if (!foldMotion && (state.ghosts.length > 0 || state.enter !== null)) {
    setState({ nonce: state.nonce, ghosts: [], enter: null });
  } else if (foldMotion && foldMotion.nonce !== state.nonce) {
    if (reduceMotion) {
      setState({ nonce: foldMotion.nonce, ghosts: [], enter: null });
    } else if (foldMotion.kind === "collapse") {
      const ghosts = previousNodes
        .filter((node) => foldMotion.targets[node.id] !== undefined)
        .map((node) => {
          const target = foldMotion.targets[node.id];
          return {
            ...node,
            position: target ?? node.position,
            className: joinClassNames(node.className, "our-tree-node--fold-exit"),
            draggable: false,
            selectable: false,
            focusable: false,
            connectable: false,
            style: { ...(node.style ?? {}), transitionDelay: "0ms" },
          };
        });
      setState({ nonce: foldMotion.nonce, ghosts, enter: null });
    } else {
      setState({
        nonce: foldMotion.nonce,
        ghosts: [],
        enter: { starts: foldMotion.starts, delaysMs: foldMotion.delaysMs, moved: false },
      });
    }
  }

  if (nodes !== previousNodes) {
    setPreviousNodes(nodes);
  }

  const ghostCount = state.ghosts.length;
  const ghostNonce = state.nonce;
  useEffect(() => {
    if (ghostCount === 0) return;
    const timer = window.setTimeout(() => {
      setState((current) => (current.nonce === ghostNonce ? { ...current, ghosts: [] } : current));
    }, TREE_MOTION_DURATION_MS + 20);
    return () => window.clearTimeout(timer);
  }, [ghostCount, ghostNonce]);

  const enterActive = state.enter !== null;
  const maxEnterDelay = state.enter ? Math.max(0, ...Object.values(state.enter.delaysMs)) : 0;
  const stateNonce = state.nonce;
  useEffect(() => {
    if (!enterActive) return;
    let innerFrame = 0;
    const outerFrame = window.requestAnimationFrame(() => {
      innerFrame = window.requestAnimationFrame(() => {
        setState((current) =>
          current.nonce === stateNonce && current.enter
            ? { ...current, enter: { ...current.enter, moved: true } }
            : current,
        );
      });
    });
    const clearTimer = window.setTimeout(
      () => {
        setState((current) =>
          current.nonce === stateNonce ? { ...current, enter: null } : current,
        );
      },
      maxEnterDelay + TREE_MOTION_DURATION_MS + 100,
    );
    return () => {
      window.cancelAnimationFrame(outerFrame);
      window.cancelAnimationFrame(innerFrame);
      window.clearTimeout(clearTimer);
    };
  }, [enterActive, maxEnterDelay, stateNonce]);

  const displayNodes = useMemo(() => {
    const enter = state.enter;
    const liveNodes = enter
      ? nodes.map((node) => {
          const delay = enter.delaysMs[node.id];
          if (delay === undefined) return node;
          const start = enter.starts[node.id];
          const className = joinClassNames(node.className, "our-tree-node--fold-enter");
          const style = { ...(node.style ?? {}), transitionDelay: `${delay}ms` };
          if (!enter.moved && start) {
            return { ...node, position: start, className, style };
          }
          return { ...node, className, style };
        })
      : nodes;
    return state.ghosts.length > 0 ? [...liveNodes, ...state.ghosts] : liveNodes;
  }, [nodes, state.enter, state.ghosts]);

  return {
    displayNodes,
    hasFoldExit: state.ghosts.length > 0,
    hasFoldEnter: state.enter !== null,
  };
}
