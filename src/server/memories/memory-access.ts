import type { Memory, Membership, PrismaClient } from "@/generated/prisma/client";

export type MemoryAccessDb = Pick<PrismaClient, "groupMembership">;

async function isGroupMember(
  db: MemoryAccessDb,
  groupId: string,
  userId: string,
): Promise<boolean> {
  const membership = await db.groupMembership.findUnique({
    where: { groupId_userId: { groupId, userId } },
    select: { id: true },
  });
  return Boolean(membership);
}

/**
 * Current-access rules for a Memory: working drafts are visible/editable by
 * their creator or Family Owners who pass the draft audience scope; published
 * and archived memories follow the live audience (Family or one group) with no
 * Family Owner group bypass.
 */
export async function resolveMemoryAccess(params: {
  db: MemoryAccessDb;
  membership: Membership;
  memory: Memory;
  actorUserId: string;
}): Promise<{ canView: boolean; canEditDraft: boolean }> {
  const { db, membership, memory, actorUserId } = params;
  const isCreator = memory.creatorUserId === actorUserId;
  const isFamilyOwner = membership.roles.includes("family_owner");
  const inAudience =
    memory.audienceType === "family" ||
    (memory.audienceGroupId !== null &&
      (await isGroupMember(db, memory.audienceGroupId, actorUserId)));
  const canManageDraft = isCreator || (isFamilyOwner && inAudience);
  if (memory.status === "draft") {
    return { canView: canManageDraft, canEditDraft: canManageDraft };
  }
  if (memory.status === "archived") {
    return { canView: inAudience, canEditDraft: false };
  }
  return { canView: inAudience, canEditDraft: canManageDraft && inAudience };
}
