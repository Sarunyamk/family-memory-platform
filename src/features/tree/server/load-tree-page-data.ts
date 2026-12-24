import { notFound } from "next/navigation";
import type { User } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/prisma";
import { actorHasCapability } from "@/server/families/evaluate-member-capabilities";
import { listGroups } from "@/server/families/groups";
import { ApiError } from "@/server/http/api-error";
import { requireFamilyReadAccess } from "@/server/members/member-access";
import { loadActiveFamilyGraph, generationForMember } from "@/server/members/member-graph";
import {
  loadMediaStateMap,
  projectMemberImage,
  resolveMemberDisplayImage,
} from "@/server/members/member-projection";
import { readFamilyTree } from "@/server/tree/tree-read";
import { TREE_CONTENT } from "../constants/tree-content";
import type {
  FamilyTreeData,
  TreeBranchOption,
  TreeDirectoryMember,
  TreeRootCandidate,
} from "../types";

export type TreePageData = {
  tree: FamilyTreeData;
  rootCandidates: TreeRootCandidate[];
  outsideMembers: TreeDirectoryMember[];
  branchOptions: TreeBranchOption[];
  activeGroupId: string | null;
  activeGroupName: string | null;
  canManageRoot: boolean;
};

async function loadTreeDirectory(params: {
  actor: User;
  familyId: string;
  visibleMemberIds: ReadonlySet<string>;
  includeRootCandidates: boolean;
}): Promise<{
  rootCandidates: TreeRootCandidate[];
  outsideMembers: TreeDirectoryMember[];
}> {
  const db = getPrisma();
  await requireFamilyReadAccess(db, params.actor, params.familyId);
  const graph = await loadActiveFamilyGraph(db, params.familyId);
  const mediaMap = await loadMediaStateMap(
    db,
    graph.members.flatMap((member) => [member.portraitMediaId, member.cardImageMediaId]),
  );
  const rootCandidates = params.includeRootCandidates
    ? graph.members.map((member) => ({
        memberId: member.id,
        nickname: member.nickname,
        alias: member.alias,
        effectiveGeneration: generationForMember(graph, member.id).effectiveGeneration,
      }))
    : [];
  const outsideMembers = graph.members
    .filter((member) => !params.visibleMemberIds.has(member.id))
    .map((member) => {
      const generation = generationForMember(graph, member.id);
      const portrait = projectMemberImage(member.portraitMediaId, mediaMap);
      const cardImage = projectMemberImage(member.cardImageMediaId, mediaMap);
      return {
        memberId: member.id,
        nickname: member.nickname,
        alias: member.alias,
        birthYear: member.birthYear,
        birthYearUnknown: member.birthYearUnknown,
        deathYear: member.deathYear,
        lifeStatus: member.lifeStatus,
        effectiveGeneration: generation.effectiveGeneration,
        computedGeneration: generation.computedGeneration,
        hasOverride: generation.hasOverride,
        generationConflict: generation.conflict,
        portrait,
        cardImage,
        displayImage: resolveMemberDisplayImage(portrait, cardImage),
      };
    })
    .sort(
      (a, b) =>
        a.effectiveGeneration - b.effectiveGeneration ||
        a.nickname.localeCompare(b.nickname, "th") ||
        a.memberId.localeCompare(b.memberId),
    );
  return { rootCandidates, outsideMembers };
}

/**
 * Loads the canonical family or group branch snapshot for the server page.
 * Root candidates are loaded only for viewers who may manage the selected
 * branch's root (family capability for the family tree, group-scoped
 * capability for a group branch). Members outside the branch snapshot are
 * loaded as a read-only directory for temporary outside-branch views without
 * changing the configured root.
 */
export async function loadTreePageData(params: {
  actor: User;
  familyId: string;
  groupId: string | null;
  canManageFamilyRoot: boolean;
}): Promise<TreePageData> {
  const db = getPrisma();
  try {
    const groupsResult = await listGroups({
      actor: params.actor,
      familyId: params.familyId,
      db,
    });
    const branchOptions: TreeBranchOption[] = [
      { id: null, label: TREE_CONTENT.branchFamilyLabel },
      ...groupsResult.groups.map((group) => ({ id: group.groupId, label: group.name })),
    ];
    const requestedGroupId = params.groupId;
    const selectedGroup = requestedGroupId
      ? (groupsResult.groups.find((group) => group.groupId === requestedGroupId) ?? null)
      : null;
    if (requestedGroupId && !selectedGroup) notFound();

    const canManageRoot = selectedGroup
      ? await actorHasCapability({
          db,
          familyId: params.familyId,
          userId: params.actor.id,
          capability: "tree.root.manage",
          groupId: selectedGroup.groupId,
        })
      : params.canManageFamilyRoot;

    const tree = await readFamilyTree({
      db,
      actor: params.actor,
      familyId: params.familyId,
      query: selectedGroup
        ? { rootContext: "group", groupContext: selectedGroup.groupId }
        : { rootContext: "family" },
    });
    const { rootCandidates, outsideMembers } = await loadTreeDirectory({
      actor: params.actor,
      familyId: params.familyId,
      visibleMemberIds: new Set(tree.members.map((member) => member.memberId)),
      includeRootCandidates: canManageRoot,
    });
    return {
      tree,
      rootCandidates,
      outsideMembers,
      branchOptions,
      activeGroupId: selectedGroup?.groupId ?? null,
      activeGroupName: selectedGroup?.name ?? null,
      canManageRoot,
    };
  } catch (error) {
    if (error instanceof ApiError) notFound();
    throw error;
  }
}
