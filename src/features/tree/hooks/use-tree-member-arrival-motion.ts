"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { joinClassNames } from "@/lib/styles/join-class-names";
import { TREE_DEAL_BUFFER_MS, TREE_DEAL_DURATION_MS } from "../constants/tree-display";
import type {
  FamilyTreeData,
  TreeFlowNode,
  TreeFoldPosition,
  TreeMemberArrivalEvent,
  TreeMemberDeal,
} from "../types";
import { buildTreeMemberDealPlan } from "../utils/tree-member-arrival";
import { getTreeMotionDuration } from "../utils/tree-viewport-storage";

type MemberDealState = {
  nonce: number;
  armed: boolean;
  moved: boolean;
  deckCenter: TreeFoldPosition;
  deals: Record<string, TreeMemberDeal>;
};

/**
 * New-member arrival motion: new cards wait hidden on the deck start position
 * until the canvas is ready, then the branch draws first and cards deal to
 * their layout slots with per-generation/sibling stagger and a fade/rotate.
 * Reduced motion skips the deal entirely.
 */
export function useTreeMemberArrivalMotion(params: {
  nodes: TreeFlowNode[];
  tree: FamilyTreeData;
  arrival: TreeMemberArrivalEvent | null;
  reduceMotion: boolean;
  ready: boolean;
}): {
  displayNodes: TreeFlowNode[];
  dealing: boolean;
  deckCenter: TreeFoldPosition | null;
  dealCount: number;
} {
  const { nodes, tree, arrival, reduceMotion, ready } = params;
  const [seenNonce, setSeenNonce] = useState(0);
  const [state, setState] = useState<MemberDealState | null>(null);

  if (arrival && arrival.nonce !== seenNonce) {
    setSeenNonce(arrival.nonce);
    const motionEnabled = !reduceMotion && getTreeMotionDuration() > 0;
    const plan = motionEnabled
      ? buildTreeMemberDealPlan({ tree, memberIds: arrival.memberIds })
      : null;
    setState(
      plan
        ? {
            nonce: arrival.nonce,
            armed: false,
            moved: false,
            deckCenter: plan.deckCenter,
            deals: Object.fromEntries(plan.deals.map((deal) => [deal.memberId, deal])),
          }
        : null,
    );
  }

  const armed = state?.armed ?? false;
  const stateNonce = state?.nonce ?? 0;
  const maxDelay = state
    ? Math.max(0, ...Object.values(state.deals).map((deal) => deal.delayMs))
    : 0;

  if (state && !state.armed && ready) {
    setState({ ...state, armed: true });
  }

  useEffect(() => {
    if (!armed) return;
    let innerFrame = 0;
    const outerFrame = window.requestAnimationFrame(() => {
      innerFrame = window.requestAnimationFrame(() => {
        setState((current) =>
          current && current.nonce === stateNonce ? { ...current, moved: true } : current,
        );
      });
    });
    return () => {
      window.cancelAnimationFrame(outerFrame);
      window.cancelAnimationFrame(innerFrame);
    };
  }, [armed, stateNonce]);

  useEffect(() => {
    if (!armed) return;
    const timer = window.setTimeout(
      () => {
        setState((current) => (current && current.nonce === stateNonce ? null : current));
      },
      maxDelay + TREE_DEAL_DURATION_MS + TREE_DEAL_BUFFER_MS,
    );
    return () => window.clearTimeout(timer);
  }, [armed, maxDelay, stateNonce]);

  const displayNodes = useMemo(() => {
    if (!state) return nodes;
    return nodes.map((node) => {
      const deal = state.deals[node.id];
      if (!deal) return node;
      if (!state.armed) {
        return {
          ...node,
          position: deal.start,
          className: joinClassNames(node.className, "our-tree-node--deal-pending"),
        };
      }
      const style = {
        ...(node.style ?? {}),
        transitionDelay: `${deal.delayMs}ms`,
        "--tree-deal-delay": `${deal.delayMs}ms`,
      } as CSSProperties;
      return {
        ...node,
        position: state.moved ? node.position : deal.start,
        className: joinClassNames(node.className, "our-tree-node--deal-enter"),
        style,
      };
    });
  }, [nodes, state]);

  return {
    displayNodes,
    dealing: armed,
    deckCenter: armed ? (state?.deckCenter ?? null) : null,
    dealCount: state ? Object.keys(state.deals).length : 0,
  };
}
