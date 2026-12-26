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

export type MemoryAudienceSource = {
  audienceType: "family" | "group";
  audienceGroupId: string | null;
};

export type MemoryAudienceContext = {
  isCreator: boolean;
  isFamilyOwner: boolean;
  inDraftAudience: boolean;
  inLiveAudience: boolean;
  canManageDraft: boolean;
};

async function inAudience(
  db: MemoryAccessDb,
  userId: string,
  source: MemoryAudienceSource,
): Promise<boolean> {
  if (source.audienceType === "family") return true;
  if (!source.audienceGroupId) return false;
  return isGroupMember(db, source.audienceGroupId, userId);
}

/**
 * Audience/permission context for draft editing, live reading, and lifecycle
 * actions. Live audience comes from the published edition snapshot; Family
 * Owners never bypass a group audience.
 */
export async function getMemoryAudienceContext(params: {
  db: MemoryAccessDb;
  membership: Membership;
  memory: Pick<Memory, "creatorUserId" | "audienceType" | "audienceGroupId">;
  edition?: MemoryAudienceSource | null;
  actorUserId: string;
}): Promise<MemoryAudienceContext> {
  const { db, membership, memory, edition, actorUserId } = params;
  const isCreator = memory.creatorUserId === actorUserId;
  const isFamilyOwner = membership.roles.includes("family_owner");
  const inDraftAudience = await inAudience(db, actorUserId, memory);
  const inLiveAudience = edition ? await inAudience(db, actorUserId, edition) : false;
  return {
    isCreator,
    isFamilyOwner,
    inDraftAudience,
    inLiveAudience,
    canManageDraft: isCreator || (isFamilyOwner && inDraftAudience),
  };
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
