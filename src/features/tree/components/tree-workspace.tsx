"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { TREE_CONTENT } from "../constants/tree-content";
import {
  TREE_FILTER_ALL_VALUE,
  TREE_LIFE_STATUS_FILTER_OPTIONS,
  TREE_MEMBER_ARRIVAL_EVENT_TTL_MS,
} from "../constants/tree-display";
import type {
  FamilyTreeData,
  TreeBranchFoldControl,
  TreeDirectoryMember,
  TreeFocusRequest,
  TreeFoldMotionDescriptor,
  TreeMemberArrivalEvent,
  TreeMemberView,
  TreeRootCandidate,
  TreeViewMode,
} from "../types";
import {
  buildTreeGenerationFilterOptions,
  filterTreeDirectoryMembers,
  filterTreeMembers,
} from "../utils/filter-tree-members";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  buildDefaultCollapsedBranchKeys,
  computeTreeFoldView,
  countHiddenByCollapsedBranches,
  countMembersAffectedByBranchToggle,
} from "../utils/compute-tree-fold-view";
import {
  buildCollapseFoldMotion,
  buildExpandFoldMotion,
  collectMissingMembers,
  collectNewMembers,
} from "../utils/build-tree-fold-motion";
import { expandTreeFoldsForMember } from "../utils/expand-tree-folds-for-member";
import { useTreeIdentityReset } from "../hooks/use-tree-identity-reset";
import {
  readStoredCollapsedBranchKeys,
  saveStoredCollapsedBranchKeys,
} from "../utils/tree-fold-storage";
import { resolveMemberArrivalFolds } from "../utils/tree-member-arrival";
import { buildTreeBoardReturnMotion } from "../utils/tree-temporary-view-motion";
import { getTreeStorageScopeKey } from "../utils/tree-viewport-storage";
import { MOTION_MOODS } from "@/lib/constants/ui/motion";
import { TreeBoard } from "./tree-board";
import { TreeHiddenMembersNote } from "./tree-hidden-members-note";
import { TreeMemberList } from "./tree-member-list";
import { TreeRootSettings } from "./tree-root-settings";
import { TreeRootUnset } from "./tree-root-unset";
import { TreeSearchResults } from "./tree-search-results";
import { TreeTemporaryMemberView } from "./tree-temporary-member-view";
import { TreeToolbar } from "./tree-toolbar";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export type TreeWorkspaceProps = {
  familyId: string;
  tree: FamilyTreeData;
  outsideMembers: readonly TreeDirectoryMember[];
  rootCandidates: readonly TreeRootCandidate[];
  canManageRoot: boolean;
};

/**
 * Client state for view switching, search focus, selection, and root
 * configuration. Tree layout/positions and authorization remain server-owned.
 */
export function TreeWorkspace({
  familyId,
  tree,
  outsideMembers,
  rootCandidates,
  canManageRoot,
}: TreeWorkspaceProps) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const scopeKey = getTreeStorageScopeKey(tree.context);
  const rootGroupId = tree.context.rootContext === "group" ? tree.context.groupContext : null;
  const identityKey = `${scopeKey}:${tree.treeRevision}`;
  const defaultSelectedMemberId =
    tree.context.rootMemberIds[0] ?? tree.members[0]?.memberId ?? null;
  const [viewMode, setViewMode] = useState<TreeViewMode>("tree");
  const [query, setQuery] = useState("");
  const [generation, setGeneration] = useState(TREE_FILTER_ALL_VALUE);
  const [lifeStatus, setLifeStatus] = useState(TREE_FILTER_ALL_VALUE);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(defaultSelectedMemberId);
  const [focusRequest, setFocusRequest] = useState<TreeFocusRequest | null>(null);
  const [temporaryMemberId, setTemporaryMemberId] = useState<string | null>(null);
  const [temporaryViewClosing, setTemporaryViewClosing] = useState(false);
  const [foldFitNonce, setFoldFitNonce] = useState(0);
  const [foldMotion, setFoldMotion] = useState<TreeFoldMotionDescriptor | null>(null);
  const [memberArrival, setMemberArrival] = useState<TreeMemberArrivalEvent | null>(null);
  const [livingArrival, setLivingArrival] = useState<TreeMemberArrivalEvent | null>(null);
  const [growthReplayNonce, setGrowthReplayNonce] = useState(0);
  const [collapsedKeys, setCollapsedKeys] = useState<string[]>(() =>
    buildDefaultCollapsedBranchKeys(tree),
  );
  const focusSequence = useRef(0);
  const foldMotionSequence = useRef(0);
  const memberArrivalSequence = useRef(0);

  useTreeIdentityReset({
    identity: identityKey,
    reset: () => {
      setViewMode("tree");
      setQuery("");
      setGeneration(TREE_FILTER_ALL_VALUE);
      setLifeStatus(TREE_FILTER_ALL_VALUE);
      setSelectedMemberId(defaultSelectedMemberId);
      setFocusRequest(null);
      setTemporaryMemberId(null);
      setTemporaryViewClosing(false);
      setFoldFitNonce(0);
      setFoldMotion(null);
      setMemberArrival(null);
      setLivingArrival(null);
      setCollapsedKeys(
        readStoredCollapsedBranchKeys(familyId, scopeKey) ?? buildDefaultCollapsedBranchKeys(tree),
      );
    },
  });

  useIsomorphicLayoutEffect(() => {
    const stored = readStoredCollapsedBranchKeys(familyId, scopeKey);
    const resolved = resolveMemberArrivalFolds({
      familyId,
      scopeKey,
      tree,
      baseCollapsedKeys: stored ?? buildDefaultCollapsedBranchKeys(tree),
    });
    setCollapsedKeys((current) =>
      current.length === resolved.collapsedKeys.length &&
      current.every((key, index) => key === resolved.collapsedKeys[index])
        ? current
        : resolved.collapsedKeys,
    );
    const nextArrival =
      resolved.arrivedMemberIds.length > 0
        ? {
            nonce: (memberArrivalSequence.current += 1),
            memberIds: resolved.arrivedMemberIds,
          }
        : null;
    const arrivalEvents = nextArrival ? [nextArrival] : [];
    arrivalEvents.forEach((event) => {
      setMemberArrival(event);
      setLivingArrival(event);
    });
  }, [familyId, scopeKey, tree]);

  useEffect(() => {
    const timer =
      memberArrival !== null
        ? window.setTimeout(() => setMemberArrival(null), TREE_MEMBER_ARRIVAL_EVENT_TTL_MS)
        : null;
    return () => {
      const cancel = timer !== null ? window.clearTimeout : () => undefined;
      cancel(timer ?? 0);
    };
  }, [memberArrival]);

  const generationOptions = useMemo(
    () => buildTreeGenerationFilterOptions(tree.members),
    [tree.members],
  );
  const searchMatches = useMemo(
    () =>
      filterTreeMembers(tree.members, {
        query,
        generation: TREE_FILTER_ALL_VALUE,
        lifeStatus: TREE_FILTER_ALL_VALUE,
      }),
    [tree.members, query],
  );
  const listMembers: readonly TreeMemberView[] = useMemo(
    () => filterTreeMembers(tree.members, { query, generation, lifeStatus }),
    [tree.members, query, generation, lifeStatus],
  );
  const outsideMatches = useMemo(
    () => filterTreeDirectoryMembers(outsideMembers, query),
    [outsideMembers, query],
  );
  const temporaryMember = useMemo(
    () => outsideMembers.find((member) => member.memberId === temporaryMemberId) ?? null,
    [outsideMembers, temporaryMemberId],
  );
  const boardReturnMotion = buildTreeBoardReturnMotion(Boolean(reduceMotion));
  const boardHidden = temporaryMember !== null || (temporaryViewClosing && !reduceMotion);

  const foldView = useMemo(
    () => computeTreeFoldView({ tree, collapsedKeys }),
    [tree, collapsedKeys],
  );
  const visibleTree = useMemo<FamilyTreeData>(
    () => ({
      ...tree,
      members: foldView.visibleMembers,
      relationships: foldView.visibleRelationships,
      summary: {
        ...tree.summary,
        visibleMemberCount: foldView.visibleMembers.length,
        relationshipCount: foldView.visibleRelationships.length,
      },
    }),
    [tree, foldView],
  );
  const foldBadges = useMemo(
    () => countHiddenByCollapsedBranches({ tree, collapsedKeys }),
    [tree, collapsedKeys],
  );
  const selectedFoldControls = useMemo<readonly TreeBranchFoldControl[]>(() => {
    const selectedId = selectedMemberId;
    return selectedId
      ? foldView.branches
          .filter((branch) => branch.parentMemberIds.includes(selectedId))
          .map((branch) => ({
            key: branch.key,
            collapsed: branch.collapsed,
            childCount: branch.childMemberIds.length,
            toggleCount: countMembersAffectedByBranchToggle({
              tree,
              collapsedKeys,
              branchKey: branch.key,
              collapsed: branch.collapsed,
            }),
          }))
          .filter((control) => control.toggleCount > 0)
      : [];
  }, [collapsedKeys, foldView.branches, selectedMemberId, tree]);

  const isTreeView = viewMode === "tree";
  const foldedCount = foldView.hiddenMemberCount;
  const foldedStatus =
    foldedCount > 0
      ? ` ${TREE_CONTENT.foldedStatusPrefix} ${foldedCount} ${TREE_CONTENT.foldedStatusSuffix}`
      : "";
  const temporaryStatus = temporaryMember ? ` ${TREE_CONTENT.temporaryStatusSuffix}` : "";
  const statusText = isTreeView
    ? `${TREE_CONTENT.treeStatusPrefix} ${foldView.visibleMembers.length} ${TREE_CONTENT.treeStatusMiddle} ${tree.members.length} ${TREE_CONTENT.treeStatusSuffix}${foldedStatus}${temporaryStatus}`
    : `${TREE_CONTENT.listStatusPrefix} ${listMembers.length} ${TREE_CONTENT.treeStatusMiddle} ${tree.members.length} ${TREE_CONTENT.listStatusSuffix}${foldedStatus}`;

  function handleRefresh(): void {
    router.refresh();
  }

  function handleSelectMember(memberId: string): void {
    setSelectedMemberId(memberId);
  }

  function handleCloseDetail(): void {
    setSelectedMemberId(null);
  }

  function applyCollapsedKeys(next: readonly string[]): void {
    const normalized = [...new Set(next)].sort();
    setCollapsedKeys(normalized);
    saveStoredCollapsedBranchKeys(familyId, normalized, scopeKey);
  }

  function handleToggleFold(branchKey: string): void {
    const branch = foldView.branches.find((item) => item.key === branchKey);
    const nextKeys = branch
      ? branch.collapsed
        ? collapsedKeys.filter((key) => key !== branchKey)
        : [...collapsedKeys, branchKey]
      : collapsedKeys;
    const nextView = computeTreeFoldView({ tree, collapsedKeys: nextKeys });
    const anchorMember = branch
      ? (tree.members.find((member) => member.memberId === branch.representativeParentId) ?? null)
      : null;
    const nonce = foldMotionSequence.current + 1;
    const descriptor =
      branch && anchorMember && !reduceMotion
        ? branch.collapsed
          ? buildExpandFoldMotion({
              nonce,
              tree,
              revealedMembers: collectNewMembers({
                before: foldView.visibleMembers,
                after: nextView.visibleMembers,
              }),
              visibleBeforeIds: new Set(foldView.visibleMembers.map((member) => member.memberId)),
              anchorPosition: anchorMember.position,
            })
          : buildCollapseFoldMotion({
              nonce,
              hiddenMembers: collectMissingMembers({
                before: foldView.visibleMembers,
                after: nextView.visibleMembers,
              }),
              anchorPosition: anchorMember.position,
            })
        : null;
    foldMotionSequence.current = descriptor ? nonce : foldMotionSequence.current;
    setFoldMotion(descriptor);
    applyCollapsedKeys(nextKeys);
    setFoldFitNonce((value) => value + 1);
  }

  function handleViewModeChange(nextMode: TreeViewMode): void {
    setTemporaryMemberId(null);
    setTemporaryViewClosing(false);
    setViewMode(nextMode);
  }

  function handleReplayGrowth(): void {
    setViewMode("tree");
    setGrowthReplayNonce((value) => value + 1);
  }

  function handleFocusMember(memberId: string): void {
    setTemporaryMemberId(null);
    setTemporaryViewClosing(false);
    const expanded = expandTreeFoldsForMember({ tree, collapsedKeys, memberId });
    const nextView = computeTreeFoldView({ tree, collapsedKeys: expanded });
    const revealed = collectNewMembers({
      before: foldView.visibleMembers,
      after: nextView.visibleMembers,
    });
    const canAnimate = !reduceMotion && revealed.length > 0;
    const nonce = foldMotionSequence.current + 1;
    const descriptor = canAnimate
      ? buildExpandFoldMotion({
          nonce,
          tree,
          revealedMembers: revealed,
          visibleBeforeIds: new Set(foldView.visibleMembers.map((member) => member.memberId)),
        })
      : null;
    foldMotionSequence.current = descriptor ? nonce : foldMotionSequence.current;
    setFoldMotion(descriptor);
    applyCollapsedKeys(expanded);
    setSelectedMemberId(memberId);
    focusSequence.current += 1;
    setFocusRequest({ memberId, nonce: focusSequence.current });
  }

  function handleOpenTemporaryMember(memberId: string): void {
    setTemporaryViewClosing(false);
    setTemporaryMemberId(memberId);
  }

  function handleCloseTemporaryMember(): void {
    setTemporaryMemberId(null);
    setTemporaryViewClosing(true);
    window.setTimeout(() => {
      document.getElementById("tree-search")?.focus();
    }, 0);
  }

  function handleTemporaryViewExitComplete(): void {
    setTemporaryViewClosing(false);
  }

  function handleShowInTree(memberId: string): void {
    setViewMode("tree");
    handleFocusMember(memberId);
  }

  function handleClearFilters(): void {
    setQuery("");
    setGeneration(TREE_FILTER_ALL_VALUE);
    setLifeStatus(TREE_FILTER_ALL_VALUE);
  }

  return tree.context.rootState === "unset" ? (
    <TreeRootUnset
      key={scopeKey}
      familyId={familyId}
      groupId={rootGroupId}
      treeRevision={tree.treeRevision}
      canManageRoot={canManageRoot}
      rootCandidates={rootCandidates}
      onSaved={handleRefresh}
    />
  ) : (
    <div className="flex flex-col gap-4 sm:gap-5">
      <TreeToolbar
        viewMode={viewMode}
        onViewModeChange={handleViewModeChange}
        onReplayGrowth={handleReplayGrowth}
        query={query}
        onQueryChange={setQuery}
        showFilters={!isTreeView}
        generationOptions={generationOptions}
        generation={generation}
        onGenerationChange={setGeneration}
        lifeStatusOptions={TREE_LIFE_STATUS_FILTER_OPTIONS}
        lifeStatus={lifeStatus}
        onLifeStatusChange={setLifeStatus}
        statusText={statusText}
      />
      {canManageRoot && rootCandidates.length > 0 ? (
        <TreeRootSettings
          key={scopeKey}
          familyId={familyId}
          groupId={rootGroupId}
          treeRevision={tree.treeRevision}
          candidates={rootCandidates}
          currentRootMemberIds={tree.context.rootMemberIds}
          onSaved={handleRefresh}
        />
      ) : null}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={viewMode}
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
          transition={{
            duration: reduceMotion ? 0 : MOTION_MOODS.neutral.seconds,
            ease: MOTION_MOODS.neutral.ease,
          }}
          className="flex flex-col gap-4"
        >
          {isTreeView ? (
            <>
              {query.trim().length > 0 ? (
                <TreeSearchResults
                  familyId={familyId}
                  matches={searchMatches}
                  outsideMatches={outsideMatches}
                  rootMemberIds={tree.context.rootMemberIds}
                  selectedMemberId={selectedMemberId}
                  onFocusMember={handleFocusMember}
                  onOpenTemporaryMember={handleOpenTemporaryMember}
                />
              ) : null}
              <motion.div
                initial={false}
                animate={boardHidden ? boardReturnMotion.hidden : boardReturnMotion.visible}
                transition={boardReturnMotion.transition}
                data-tree-board-stage="true"
                className={boardHidden ? "hidden" : "flex flex-col gap-4"}
              >
                <TreeBoard
                  familyId={familyId}
                  tree={tree}
                  visibleTree={visibleTree}
                  selectedMemberId={selectedMemberId}
                  focusRequest={focusRequest}
                  foldBadges={foldBadges}
                  foldFitNonce={foldFitNonce}
                  foldMotion={foldMotion}
                  memberArrival={memberArrival}
                  livingArrival={livingArrival}
                  growthReplayNonce={growthReplayNonce}
                  foldControls={selectedFoldControls}
                  onToggleFold={handleToggleFold}
                  onSelectMember={handleSelectMember}
                  onCloseDetail={handleCloseDetail}
                />
              </motion.div>
              <AnimatePresence initial={false} onExitComplete={handleTemporaryViewExitComplete}>
                {temporaryMember ? (
                  <TreeTemporaryMemberView
                    key={temporaryMember.memberId}
                    familyId={familyId}
                    member={temporaryMember}
                    onBack={handleCloseTemporaryMember}
                  />
                ) : null}
              </AnimatePresence>
            </>
          ) : (
            <TreeMemberList
              familyId={familyId}
              members={listMembers}
              rootMemberIds={tree.context.rootMemberIds}
              selectedMemberId={selectedMemberId}
              onShowInTree={handleShowInTree}
              onClearFilters={handleClearFilters}
            />
          )}
        </motion.div>
      </AnimatePresence>
      <TreeHiddenMembersNote
        familyId={familyId}
        visibleMemberCount={tree.summary.visibleMemberCount}
        activeMemberCount={tree.summary.activeMemberCount}
        hiddenMemberCount={tree.summary.hiddenMemberCount}
      />
    </div>
  );
}
