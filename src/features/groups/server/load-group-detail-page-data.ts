import { isUuid } from "@/lib/validation/is-uuid";
import { notFound } from "next/navigation";
import type { User } from "@/generated/prisma/client";
import { treeRootScopeKeyForGroup } from "@/domain/constants/tree";
import { getPrisma } from "@/server/db/prisma";
import { isPlatformSuperAdmin } from "@/server/families/family-access";
import { evaluateMemberCapabilitiesInFamily } from "@/server/families/evaluate-member-capabilities";
import type {
  GroupDetailView,
  GroupMemberCandidate,
  GroupMemberView,
  GroupRoleValue,
  GroupTreeRootMemberOption,
  GroupTreeRootState,
  GroupViewerAccess,
} from "../types";

export type GroupDetailPageData =
  | { canAccess: false }
  | ({
      canAccess: true;
      group: GroupDetailView;
      candidates: GroupMemberCandidate[];
      treeRoot: GroupTreeRootState;
    } & GroupViewerAccess);

/** Loads group members/candidates/tree root for a group-scope manager. */
export async function loadGroupDetailPageData(params: {
  actor: User;
  familyId: string;
  groupId: string;
}): Promise<GroupDetailPageData> {
  const { actor, familyId, groupId } = params;
  if (!isUuid(groupId)) notFound();
  const db = getPrisma();
  const superAdmin = isPlatformSuperAdmin(actor);
  const canManage =
    superAdmin ||
    (
      await evaluateMemberCapabilitiesInFamily({
        db,
        familyId,
        userId: actor.id,
        groupId,
      })
    ).capabilities["group.manage"];
  const group = await db.group.findFirst({
    where: { id: groupId, familyId },
    select: {
      id: true,
      familyId: true,
      name: true,
      description: true,
      revision: true,
      memberships: {
        select: {
          userId: true,
          roles: true,
          user: { select: { username: true } },
        },
      },
    },
  });
  if (!group) notFound();
  const viewerMembership = group.memberships.find((item) => item.userId === actor.id) ?? null;
  const viewerIsMember = viewerMembership !== null;
  const viewerIsOwner = Boolean(viewerMembership?.roles.includes("group_owner"));
  if (!canManage && !viewerIsMember) return { canAccess: false };

  const members: GroupMemberView[] = group.memberships
    .map((membership) => ({
      userId: membership.userId,
      username: membership.user.username ?? membership.userId,
      roles: membership.roles as GroupRoleValue[],
    }))
    .sort((first, second) => first.username.localeCompare(second.username, "th"));

  const owner = members.find((member) => member.roles.includes("group_owner")) ?? null;
  const actorMembership = await db.membership.findUnique({
    where: { familyId_userId: { familyId, userId: actor.id } },
    select: { id: true },
  });
  const treeCapabilities = actorMembership
    ? (
        await evaluateMemberCapabilitiesInFamily({
          db,
          familyId,
          userId: actor.id,
          groupId,
        })
      ).capabilities
    : null;
  const canManageTreeRoot = Boolean(treeCapabilities?.["tree.root.manage"]);
  const [membershipRows, familyRow, treeRootRow, familyMembers] = await Promise.all([
    db.membership.findMany({
      where: { familyId, user: { status: "active" } },
      select: { userId: true, user: { select: { username: true } } },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    }),
    db.family.findUnique({
      where: { id: familyId },
      select: { treeRevision: true },
    }),
    db.treeRoot.findUnique({
      where: {
        familyId_scopeKey: { familyId, scopeKey: treeRootScopeKeyForGroup(groupId) },
      },
      select: { rootMemberIds: true },
    }),
    db.member.findMany({
      where: { familyId, deletedAt: null },
      select: { id: true, nickname: true, alias: true },
      orderBy: [{ nickname: "asc" }, { id: "asc" }],
    }),
  ]);
  const candidates: GroupMemberCandidate[] = membershipRows.map((row) => ({
    userId: row.userId,
    username: row.user.username ?? row.userId,
  }));
  const memberOptions: GroupTreeRootMemberOption[] = familyMembers.map((member) => ({
    memberId: member.id,
    nickname: member.nickname,
    alias: member.alias,
  }));
  const validMemberIds = new Set(memberOptions.map((member) => member.memberId));

  return {
    canAccess: true,
    canManage,
    isMember: viewerIsMember,
    isOwner: viewerIsOwner,
    group: {
      groupId: group.id,
      familyId: group.familyId,
      name: group.name,
      description: group.description,
      groupRevision: group.revision,
      ownerUserId: owner?.userId ?? null,
      members,
    },
    candidates,
    treeRoot: {
      canManage: canManageTreeRoot,
      treeRevision: familyRow?.treeRevision ?? 1,
      rootMemberIds: (treeRootRow?.rootMemberIds ?? []).filter((id) => validMemberIds.has(id)),
      memberOptions,
    },
  };
}
