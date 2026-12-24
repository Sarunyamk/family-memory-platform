"use client";

import { ReactFlowProvider } from "@xyflow/react";
import type { FamilyTreeData, TreeDirectoryMember, TreeRootCandidate } from "../types";
import { TreeWorkspace } from "./tree-workspace";

export type FamilyTreeExperienceProps = {
  familyId: string;
  tree: FamilyTreeData;
  outsideMembers: readonly TreeDirectoryMember[];
  rootCandidates: readonly TreeRootCandidate[];
  canManageRoot: boolean;
};

/** Client boundary that provides React Flow context to the tree workspace. */
export function FamilyTreeExperience({
  familyId,
  tree,
  outsideMembers,
  rootCandidates,
  canManageRoot,
}: FamilyTreeExperienceProps) {
  return (
    <ReactFlowProvider>
      <TreeWorkspace
        familyId={familyId}
        tree={tree}
        outsideMembers={outsideMembers}
        rootCandidates={rootCandidates}
        canManageRoot={canManageRoot}
      />
    </ReactFlowProvider>
  );
}
