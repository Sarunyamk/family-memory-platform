import { isUuid } from "@/lib/validation/is-uuid";
import { notFound } from "next/navigation";
import type { User } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/prisma";
import { isPlatformSuperAdmin } from "@/server/families/family-access";
import { evaluateMemberCapabilitiesInFamily } from "@/server/families/evaluate-member-capabilities";
import type {
  GroupDetailView,
  GroupMemberCandidate,
  GroupMemberView,
  GroupRoleValue,
} from "../types";

export type GroupDetailPageData =
  | { canAccess: false }
  | {
      canAccess: true;
      group: GroupDetailView;
      candidates: GroupMemberCandidate[];
    };

/** Loads group members/candidates only for a group-scope manager. */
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
  if (!canManage) return { canAccess: false };

  const members: GroupMemberView[] = group.memberships
    .map((membership) => ({
      userId: membership.userId,
      username: membership.user.username ?? membership.userId,
      roles: membership.roles as GroupRoleValue[],
    }))
    .sort((first, second) => first.username.localeCompare(second.username, "th"));

  const owner = members.find((member) => member.roles.includes("group_owner")) ?? null;
  const membershipRows = await db.membership.findMany({
    where: { familyId, user: { status: "active" } },
    select: { userId: true, user: { select: { username: true } } },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  const candidates: GroupMemberCandidate[] = membershipRows.map((row) => ({
    userId: row.userId,
    username: row.user.username ?? row.userId,
  }));

  return {
    canAccess: true,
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
  };
}
