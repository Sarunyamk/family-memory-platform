"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { TREE_CONTENT } from "../constants/tree-content";
import { TREE_FILTER_ALL_VALUE, TREE_LIFE_STATUS_FILTER_OPTIONS } from "../constants/tree-display";
import type {
  FamilyTreeData,
  TreeBranchFoldControl,
  TreeFocusRequest,
  TreeMemberView,
  TreeRootCandidate,
  TreeViewMode,
} from "../types";
import { buildTreeGenerationFilterOptions, filterTreeMembers } from "../utils/filter-tree-members";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  buildDefaultCollapsedBranchKeys,
  computeTreeFoldView,
  countHiddenByCollapsedBranches,
  countMembersAffectedByBranchToggle,
} from "../utils/compute-tree-fold-view";
import { expandTreeFoldsForMember } from "../utils/expand-tree-folds-for-member";
import {
  readStoredCollapsedBranchKeys,
  saveStoredCollapsedBranchKeys,
} from "../utils/tree-fold-storage";
import { getTreeStorageScopeKey } from "../utils/tree-viewport-storage";
import { MOTION_EASING } from "@/lib/constants/ui/motion";
import { TreeBoard } from "./tree-board";
import { TreeHiddenMembersNote } from "./tree-hidden-members-note";
import { TreeMemberList } from "./tree-member-list";
import { TreeRootSettings } from "./tree-root-settings";
import { TreeRootUnset } from "./tree-root-unset";
import { TreeSearchResults } from "./tree-search-results";
import { TreeToolbar } from "./tree-toolbar";

export type TreeWorkspaceProps = {
  familyId: string;
  tree: FamilyTreeData;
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
  rootCandidates,
  canManageRoot,
}: TreeWorkspaceProps) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const scopeKey = getTreeStorageScopeKey(tree.context);
  const rootGroupId = tree.context.rootContext === "group" ? tree.context.groupContext : null;
  const [viewMode, setViewMode] = useState<TreeViewMode>("tree");
  const [query, setQuery] = useState("");
  const [generation, setGeneration] = useState(TREE_FILTER_ALL_VALUE);
  const [lifeStatus, setLifeStatus] = useState(TREE_FILTER_ALL_VALUE);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(
    tree.context.rootMemberIds[0] ?? tree.members[0]?.memberId ?? null,
  );
  const [focusRequest, setFocusRequest] = useState<TreeFocusRequest | null>(null);
  const [foldFitNonce, setFoldFitNonce] = useState(0);
  const [collapsedKeys, setCollapsedKeys] = useState<string[]>(() =>
    buildDefaultCollapsedBranchKeys(tree),
  );
  const focusSequence = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const stored = readStoredCollapsedBranchKeys(familyId, scopeKey);
      setCollapsedKeys((current) => stored ?? current);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [familyId, scopeKey]);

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
  const statusText = isTreeView
    ? `${TREE_CONTENT.treeStatusPrefix} ${foldView.visibleMembers.length} ${TREE_CONTENT.treeStatusMiddle} ${tree.members.length} ${TREE_CONTENT.treeStatusSuffix}${foldedStatus}`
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
    const isCollapsed = collapsedKeys.includes(branchKey);
    applyCollapsedKeys(
      isCollapsed
        ? collapsedKeys.filter((key) => key !== branchKey)
        : [...collapsedKeys, branchKey],
    );
    setFoldFitNonce((value) => value + 1);
  }

  function handleFocusMember(memberId: string): void {
    const expanded = expandTreeFoldsForMember({ tree, collapsedKeys, memberId });
    applyCollapsedKeys(expanded);
    setSelectedMemberId(memberId);
    focusSequence.current += 1;
    setFocusRequest({ memberId, nonce: focusSequence.current });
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
        onViewModeChange={setViewMode}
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
          transition={{ duration: reduceMotion ? 0 : 0.2, ease: MOTION_EASING.out }}
          className="flex flex-col gap-4"
        >
          {isTreeView ? (
            <>
              {query.trim().length > 0 ? (
                <TreeSearchResults
                  matches={searchMatches}
                  rootMemberIds={tree.context.rootMemberIds}
                  selectedMemberId={selectedMemberId}
                  onFocusMember={handleFocusMember}
                />
              ) : null}
              <TreeBoard
                familyId={familyId}
                tree={tree}
                visibleTree={visibleTree}
                selectedMemberId={selectedMemberId}
                focusRequest={focusRequest}
                foldBadges={foldBadges}
                foldFitNonce={foldFitNonce}
                foldControls={selectedFoldControls}
                onToggleFold={handleToggleFold}
                onSelectMember={handleSelectMember}
                onCloseDetail={handleCloseDetail}
              />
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
