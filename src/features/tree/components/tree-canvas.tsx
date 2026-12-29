"use client";

import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import {
  Background,
  BackgroundVariant,
  ReactFlow,
  useReactFlow,
  type EdgeTypes,
  type NodeTypes,
  type ReactFlowInstance,
} from "@xyflow/react";
import { useAmbientActive } from "@/components/motion/use-ambient-active";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { MOTION_MOODS } from "@/lib/constants/ui/motion";
import { TREE_CONTENT } from "../constants/tree-content";
import type {
  FamilyTreeData,
  TreeFlowEdge,
  TreeFlowNode,
  TreeFocusRequest,
  TreeFoldMotionDescriptor,
  TreeMemberArrivalEvent,
} from "../types";
import { useTreeCameraMotion } from "../hooks/use-tree-camera-motion";
import { useTreeEdgeArrival } from "../hooks/use-tree-edge-arrival";
import { useTreeFoldMotion } from "../hooks/use-tree-fold-motion";
import { useTreeLayoutMorph } from "../hooks/use-tree-layout-morph";
import { useTreeMemberArrivalMotion } from "../hooks/use-tree-member-arrival-motion";
import { useTreeLeafFall } from "../hooks/use-tree-leaf-fall";
import { applyInitialTreeViewport } from "../utils/apply-initial-tree-viewport";
import { buildTreeFlowModel } from "../utils/build-tree-flow-model";
import { getTreeFitPadding } from "../utils/get-tree-fit-padding";
import { getTreeDetailReveal, getTreeDetailShiftPx } from "../utils/get-tree-detail-reveal";
import { getTreeMemberCenter } from "../utils/get-tree-member-center";
import { TREE_CAMERA_MAX_ZOOM, TREE_CAMERA_MIN_ZOOM } from "../utils/tree-camera-viewport";
import { applyTreeEdgeArrivalDraw } from "../utils/tree-edge-arrival";
import {
  getTreeMotionDuration,
  getTreeStorageScopeKey,
  saveStoredTreeViewport,
} from "../utils/tree-viewport-storage";
import { LivingTreeFallingLeaves } from "./living-tree-falling-leaves";
import { LivingTreeLayer } from "./living-tree-layer";
import { TreeAmbientLeaves } from "./tree-ambient-leaves";
import { TreeCanvasControls } from "./tree-canvas-controls";
import { TreeCardDeck } from "./tree-card-deck";
import { TreeEdgeGhosts } from "./tree-edge-ghosts";
import { TreeLegend } from "./tree-legend";
import { TreeMemberNode } from "./tree-member-node";
import { TreeRelationshipEdge } from "./tree-relationship-edge";

const TREE_NODE_TYPES = { member: TreeMemberNode } as unknown as NodeTypes;
const TREE_EDGE_TYPES = { relationship: TreeRelationshipEdge } as unknown as EdgeTypes;
const HINT_VISIBLE_MS = 8000;
const EMPTY_ARRIVAL_MEMBER_IDS: readonly string[] = [];

export type TreeCanvasProps = {
  tree: FamilyTreeData;
  selectedMemberId: string | null;
  focusRequest: TreeFocusRequest | null;
  foldBadgeByMemberId?: Readonly<Record<string, number>>;
  foldFitNonce?: number;
  foldMotion?: TreeFoldMotionDescriptor | null;
  memberArrival?: TreeMemberArrivalEvent | null;
  livingArrival?: TreeMemberArrivalEvent | null;
  growthReplayNonce?: number;
  onSelectMember: (memberId: string) => void;
};

export function TreeCanvas({
  tree,
  selectedMemberId,
  focusRequest,
  foldBadgeByMemberId,
  foldFitNonce,
  foldMotion = null,
  memberArrival = null,
  livingArrival = null,
  growthReplayNonce = 0,
  onSelectMember,
}: TreeCanvasProps) {
  const instance = useReactFlow<TreeFlowNode, TreeFlowEdge>();
  const reduceMotion = useReducedMotion();
  const { ref: ambientRef, active: ambientActive } = useAmbientActive<HTMLSpanElement>();
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [hintVisible, setHintVisible] = useState(true);
  const [canvasReady, setCanvasReady] = useState(false);
  const livingArrivalEvent = livingArrival ?? memberArrival;
  const livingArrivalNonce = livingArrivalEvent?.nonce ?? 0;
  const livingArrivalMemberIds = livingArrivalEvent?.memberIds ?? EMPTY_ARRIVAL_MEMBER_IDS;
  const leafFall = useTreeLeafFall(Boolean(reduceMotion));
  const model = useMemo(
    () =>
      buildTreeFlowModel({
        tree,
        selectedMemberId,
        foldBadgeByMemberId,
        arrivingMemberIds: livingArrivalMemberIds,
      }),
    [tree, selectedMemberId, foldBadgeByMemberId, livingArrivalMemberIds],
  );
  const layoutMorph = useTreeLayoutMorph({
    familyId: tree.familyId,
    nodes: model.nodes,
    reduceMotion: Boolean(reduceMotion),
  });
  const foldMotionState = useTreeFoldMotion({
    nodes: layoutMorph.displayNodes,
    foldMotion,
    reduceMotion: Boolean(reduceMotion),
  });
  const cameraMotion = useTreeCameraMotion({
    tree,
    canvasRef,
    reduceMotion: Boolean(reduceMotion),
  });
  const memberDeal = useTreeMemberArrivalMotion({
    nodes: foldMotionState.displayNodes,
    tree,
    arrival: memberArrival,
    reduceMotion: Boolean(reduceMotion),
    ready: canvasReady,
  });
  const scopeKey = getTreeStorageScopeKey(tree.context);
  const livingKey = `${scopeKey}:${tree.context.rootMemberIds.join("|")}:${growthReplayNonce}`;
  const edgeArrival = useTreeEdgeArrival({
    familyId: tree.familyId,
    scopeKey,
    treeRevision: tree.treeRevision,
    edges: model.edges,
    reduceMotion: Boolean(reduceMotion),
    foldMotion,
    ready: canvasReady,
  });
  const displayEdges = useMemo(() => {
    const arrived = applyTreeEdgeArrivalDraw(model.edges, edgeArrival.drawEdgeIds);
    return arrived.map((edge) =>
      edge.data
        ? {
            ...edge,
            data: {
              ...edge.data,
              replayKey: livingKey,
              arrivalKey: livingArrivalNonce,
            },
          }
        : edge,
    );
  }, [model.edges, edgeArrival.drawEdgeIds, livingKey, livingArrivalNonce]);

  function applyTreeDetailReveal(zoom: number): void {
    stageRef.current?.style.setProperty("--tree-detail-reveal", String(getTreeDetailReveal(zoom)));
    stageRef.current?.style.setProperty("--tree-detail-shift", `${getTreeDetailShiftPx(zoom)}px`);
  }

  function handleInit(flow: ReactFlowInstance<TreeFlowNode, TreeFlowEdge>): void {
    void applyInitialTreeViewport({ flow, familyId: tree.familyId, tree }).then(() => {
      applyTreeDetailReveal(flow.getZoom());
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => setCanvasReady(true));
      });
    });
  }

  function dismissHint(): void {
    setHintVisible(false);
  }

  function handlePaneClick(event: ReactMouseEvent<Element>): void {
    const rect = canvasRef.current?.getBoundingClientRect();
    const localX = rect ? event.clientX - rect.left : event.clientX;
    const localY = rect ? event.clientY - rect.top : event.clientY;
    leafFall.triggerLeafFall(localX, localY);
  }

  useEffect(() => {
    const timeout = window.setTimeout(() => setHintVisible(false), HINT_VISIBLE_MS);
    return () => window.clearTimeout(timeout);
  }, []);

  useEffect(() => {
    const timer =
      foldFitNonce && foldFitNonce > 0
        ? window.setTimeout(() => {
            void instance.fitView({
              padding: getTreeFitPadding(),
              maxZoom: 1,
              duration: getTreeMotionDuration(),
            });
          }, 60)
        : null;
    return () => {
      const cancel = timer !== null ? window.clearTimeout : () => undefined;
      cancel(timer ?? 0);
    };
  }, [foldFitNonce, instance]);

  useEffect(() => {
    const target = focusRequest
      ? (tree.members.find((member) => member.memberId === focusRequest.memberId) ?? null)
      : null;
    const frame = target
      ? window.requestAnimationFrame(() => {
          const center = getTreeMemberCenter(target, tree.summary.layout);
          void instance.setCenter(center.x, center.y, {
            zoom: Math.max(instance.getZoom(), 1),
            duration: getTreeMotionDuration(),
          });
        })
      : null;
    return () => {
      const cancelFrame = frame !== null ? window.cancelAnimationFrame : () => undefined;
      cancelFrame(frame ?? 0);
    };
  }, [focusRequest, instance, tree.members, tree.summary.layout]);

  return (
    <div
      ref={stageRef}
      data-tree-layout-morphing={layoutMorph.hasMorphStarts ? "true" : "false"}
      data-tree-fold-exiting={foldMotionState.hasFoldExit ? "true" : "false"}
      data-tree-fold-entering={foldMotionState.hasFoldEnter ? "true" : "false"}
      data-tree-camera-motion={cameraMotion.cameraMotionActive ? "true" : "false"}
      data-tree-edge-arrival={edgeArrival.active ? "true" : "false"}
      data-tree-deal={memberDeal.dealing ? "true" : "false"}
      data-tree-ambient-paused={ambientActive ? "false" : "true"}
      className="our-tree-stage flex h-[min(72vh,660px)] min-h-[480px] w-full flex-col overflow-hidden rounded-[22px] border border-gold-soft/70 bg-surface shadow-card"
    >
      <div
        ref={canvasRef}
        role="region"
        aria-label={TREE_CONTENT.canvasLabel}
        className="our-tree-canvas relative min-h-0 flex-1"
      >
        <div className="our-tree-flow">
          <ReactFlow<TreeFlowNode, TreeFlowEdge>
            nodes={memberDeal.displayNodes}
            edges={displayEdges}
            nodeTypes={TREE_NODE_TYPES}
            edgeTypes={TREE_EDGE_TYPES}
            onInit={handleInit}
            onNodeClick={(_event, node) => {
              dismissHint();
              onSelectMember(node.data.memberId);
            }}
            onPaneClick={handlePaneClick}
            onMoveStart={dismissHint}
            onMove={(_event, viewport) => applyTreeDetailReveal(viewport.zoom)}
            onMoveEnd={(_event, viewport) => {
              applyTreeDetailReveal(viewport.zoom);
              saveStoredTreeViewport(tree.familyId, viewport, getTreeStorageScopeKey(tree.context));
            }}
            nodesDraggable={false}
            nodesConnectable={false}
            edgesFocusable={false}
            selectNodesOnDrag={false}
            minZoom={TREE_CAMERA_MIN_ZOOM}
            maxZoom={TREE_CAMERA_MAX_ZOOM}
            fitViewOptions={{ padding: getTreeFitPadding(), maxZoom: 1 }}
            proOptions={{ hideAttribution: true }}
            onlyRenderVisibleElements={
              !foldMotionState.hasFoldEnter &&
              !foldMotionState.hasFoldExit &&
              !cameraMotion.cameraMotionActive
            }
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={26}
              size={1}
              color="var(--or-gold-decor)"
            />
            <TreeEdgeGhosts edges={edgeArrival.fadeEdges} />
            <TreeCardDeck center={memberDeal.deckCenter} />
            <LivingTreeLayer key={livingKey} tree={tree} ambientPaused={!ambientActive} />
          </ReactFlow>
        </div>
        <span ref={ambientRef} aria-hidden="true" className="our-tree-ambient-probe" />
        <LivingTreeFallingLeaves bursts={leafFall.bursts} />
        <TreeAmbientLeaves />
        <AnimatePresence>
          {hintVisible ? (
            <motion.p
              initial={reduceMotion ? false : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{
                duration: reduceMotion ? 0 : MOTION_MOODS.neutral.seconds,
                ease: MOTION_MOODS.neutral.ease,
              }}
              className="pointer-events-none absolute left-1/2 top-3 z-20 w-max max-w-[92%] -translate-x-1/2 rounded-pill bg-primary/90 px-4 py-1.5 text-center text-meta leading-snug text-primary-foreground shadow-soft"
            >
              {TREE_CONTENT.treeHint}
            </motion.p>
          ) : null}
        </AnimatePresence>
        <TreeCanvasControls tree={tree} />
      </div>
      <div className="shrink-0 border-t border-gold-soft/60 bg-surface/95">
        <TreeLegend />
      </div>
    </div>
  );
}
