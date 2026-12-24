"use client";

import { ReactFlowProvider } from "@xyflow/react";
import type { FamilyTreeData, TreeRootCandidate } from "../types";
import { TreeWorkspace } from "./tree-workspace";

export type FamilyTreeExperienceProps = {
  familyId: string;
  tree: FamilyTreeData;
  rootCandidates: readonly TreeRootCandidate[];
  canManageRoot: boolean;
};

/** Client boundary that provides React Flow context to the tree workspace. */
export function FamilyTreeExperience({
  familyId,
  tree,
  rootCandidates,
  canManageRoot,
}: FamilyTreeExperienceProps) {
  return (
    <ReactFlowProvider>
      <TreeWorkspace
        familyId={familyId}
        tree={tree}
        rootCandidates={rootCandidates}
        canManageRoot={canManageRoot}
      />
    </ReactFlowProvider>
  );
}
