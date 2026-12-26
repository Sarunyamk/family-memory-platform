import type { Prisma, PrismaClient, User } from "@/generated/prisma/client";
import { MEMORY_AUDIT_ACTIONS } from "@/domain/constants/memories";
import type { DeleteMemoryInput } from "@/domain/schemas/memory";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { requireActiveFamilyMembership } from "@/server/families/family-access";
import { notFoundOrNoAccessError, revisionConflictError } from "@/server/http/api-errors";
import {
  assertMemoryLifecyclePermission,
  getMemoryAudienceContext,
  resolveMemoryLifecyclePermission,
} from "./memory-access";

const DRAFT_SCENE_OWNER_TYPE = "memory_draft_scene";
const PUBLISHED_SCENE_OWNER_TYPE = "memory_published_scene";

function roleSummary(membership: { roles: readonly string[] }): string {
  return membership.roles[0] ?? "family_member";
}

async function deleteSceneMediaReferences(
  tx: Prisma.TransactionClient,
  ownerType: typeof DRAFT_SCENE_OWNER_TYPE | typeof PUBLISHED_SCENE_OWNER_TYPE,
  ownerIds: readonly string[],
): Promise<number> {
  if (ownerIds.length === 0) return 0;
  const result = await tx.mediaReference.deleteMany({
    where: { ownerType, ownerId: { in: [...ownerIds] } },
  });
  return result.count;
}

/**
 * Permanently deletes a Memory after explicit confirmation (ADR-0031). No
 * trash/restore exists for Memories; child rows (scenes, published edition,
 * tags, guards, likes) cascade with the Memory row. Shared Media files are
 * never deleted; only this Memory's MediaReference rows are removed so future
 * orphan cleanup can decide based on remaining references. Count quota is
 * returned immediately because usage is derived from Memory rows.
 */
export async function deleteMemory(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memoryId: string;
  input: DeleteMemoryInput;
  requestId: string;
}): Promise<void> {
  const { db, actor, familyId, memoryId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(memoryId)) throw notFoundOrNoAccessError();
  await db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `memory:${memoryId}`);
    const access = await requireActiveFamilyMembership(tx, actor, familyId);
    const memory = await tx.memory.findFirst({
      where: { id: memoryId, familyId },
      include: {
        scenes: { select: { id: true } },
        publishedEdition: {
          select: {
            audienceType: true,
            audienceGroupId: true,
            scenes: { select: { id: true } },
          },
        },
        _count: { select: { likes: true, tags: true } },
      },
    });
    if (!memory) throw notFoundOrNoAccessError();
    const context = await getMemoryAudienceContext({
      db: tx,
      membership: access.membership,
      memory,
      edition: memory.publishedEdition,
      actorUserId: access.actor.id,
    });
    const permission = resolveMemoryLifecyclePermission({ memory, context });
    assertMemoryLifecyclePermission(permission);
    if (memory.statusRevision !== input.expectedStatusRevision) {
      throw revisionConflictError();
    }

    const draftSceneIds = memory.scenes.map((scene) => scene.id);
    const publishedSceneIds = memory.publishedEdition?.scenes.map((scene) => scene.id) ?? [];
    const draftRefsRemoved = await deleteSceneMediaReferences(
      tx,
      DRAFT_SCENE_OWNER_TYPE,
      draftSceneIds,
    );
    const publishedRefsRemoved = await deleteSceneMediaReferences(
      tx,
      PUBLISHED_SCENE_OWNER_TYPE,
      publishedSceneIds,
    );
    await tx.memory.delete({ where: { id: memory.id } });
    const now = new Date();
    const mediaReferenceCount = draftRefsRemoved + publishedRefsRemoved;
    await tx.deletionLedger.create({
      data: {
        entityType: "memory",
        entityId: memory.id,
        familyId,
        actorUserId: access.actor.id,
        kind: "permanent_delete",
        occurredAt: now,
        requestId,
        metadata: {
          previousStatus: memory.status,
          creatorUserId: memory.creatorUserId,
          draftRevision: memory.draftRevision,
          publishedRevision: memory.publishedRevision,
          statusRevision: memory.statusRevision,
          sceneCount: draftSceneIds.length,
          publishedSceneCount: publishedSceneIds.length,
          tagCount: memory._count.tags,
          likeCount: memory._count.likes,
          mediaReferenceCount,
          quotaCountReturned: 1,
        },
      },
    });
    await writeAuditEvent(tx, {
      action: MEMORY_AUDIT_ACTIONS.memoryDelete,
      actorUserId: access.actor.id,
      actorRoleSummary: roleSummary(access.membership),
      familyId,
      targetType: "memory",
      targetId: memory.id,
      outcome: "success",
      requestId,
      changeSummary: {
        previousStatus: memory.status,
        statusRevision: memory.statusRevision,
        sceneCount: draftSceneIds.length,
        publishedSceneCount: publishedSceneIds.length,
        tagCount: memory._count.tags,
        likeCount: memory._count.likes,
        mediaReferenceCount,
        quotaCountReturned: 1,
      },
    });
  }, DB_TRANSACTION_OPTIONS);
}

/**
 * K2 replay for permanent delete: the Memory row is already gone, so replay
 * re-checks that the same actor still has an active Family membership. Keys
 * are actor-scoped by the idempotency engine.
 */
export async function assertMemoryDeleteReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memoryId: string;
}): Promise<void> {
  const { db, actor, familyId, memoryId } = params;
  if (!isUuid(familyId) || !isUuid(memoryId)) throw notFoundOrNoAccessError();
  await requireActiveFamilyMembership(db, actor, familyId);
}
