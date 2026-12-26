import type { Prisma, PrismaClient, User } from "@/generated/prisma/client";
import { API_ERROR_CODES, API_ERROR_MESSAGES } from "@/domain/constants/api-errors";
import { MEMORY_AUDIT_ACTIONS } from "@/domain/constants/memories";
import type {
  MemoryDetailView,
  MemoryLifecycleInput,
  PublishMemoryInput,
} from "@/domain/schemas/memory";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { requireActiveFamilyMembership } from "@/server/families/family-access";
import { ApiError } from "@/server/http/api-error";
import {
  forbiddenError,
  notFoundOrNoAccessError,
  revisionConflictError,
  stateConflictError,
  validationFailedError,
} from "@/server/http/api-errors";
import { getMemoryAudienceContext, type MemoryAudienceContext } from "./memory-access";
import { assertMemoryMediaEligible } from "./memory-media-eligibility";
import { getMemoryDetail } from "./memory-read";
import { assertMemoryAudienceAllowed, audienceInputFromRow } from "./memories";

const PUBLISHED_SCENE_OWNER_TYPE = "memory_published_scene";
const PUBLISHED_SCENE_SLOT_KEY = "media";

function roleSummary(membership: { roles: readonly string[] }): string {
  return membership.roles[0] ?? "family_member";
}

function publishNotReadyError(): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.publishNotReady,
    message: API_ERROR_MESSAGES.publishNotReady,
  });
}

function publishConfirmRequiredError(): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.publishConfirmRequired,
    message: API_ERROR_MESSAGES.publishConfirmRequired,
  });
}

function audienceSourceNotAllowedError(): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.audienceSourceNotAllowed,
    message: API_ERROR_MESSAGES.audienceSourceNotAllowed,
  });
}

function memoryArchivedError(): ApiError {
  return new ApiError({
    status: 409,
    code: API_ERROR_CODES.memoryArchived,
    message: API_ERROR_MESSAGES.memoryArchived,
  });
}

function requiresExpansionConfirmation(
  previous: { audienceType: "family" | "group"; audienceGroupId: string | null },
  next: { audienceType: "family" | "group"; audienceGroupId: string | null },
): boolean {
  const same =
    previous.audienceType === next.audienceType &&
    (previous.audienceType === "family" || previous.audienceGroupId === next.audienceGroupId);
  if (same) return false;
  // Family -> one group is a narrowing; every other change needs confirmation.
  return !(previous.audienceType === "family" && next.audienceType === "group");
}

type LifecycleMemory = Prisma.MemoryGetPayload<{
  include: {
    publishedEdition: {
      select: {
        id: true;
        publishedRevision: true;
        audienceType: true;
        audienceGroupId: true;
        scenes: { select: { id: true } };
      };
    };
  };
}>;

function resolveLifecyclePermission(params: {
  memory: Pick<LifecycleMemory, "status" | "archivedFromStatus">;
  context: MemoryAudienceContext;
}): { canView: boolean; canManage: boolean } {
  const { memory, context } = params;
  if (memory.status === "draft") {
    return { canView: context.canManageDraft, canManage: context.canManageDraft };
  }
  if (memory.status === "published") {
    return {
      canView: context.inLiveAudience,
      canManage: context.inLiveAudience && context.canManageDraft,
    };
  }
  if (memory.archivedFromStatus === "published") {
    return {
      canView: context.inLiveAudience,
      canManage: context.inLiveAudience && context.canManageDraft,
    };
  }
  return { canView: context.canManageDraft, canManage: context.canManageDraft };
}

function assertLifecyclePermission(permission: { canView: boolean; canManage: boolean }): void {
  if (permission.canManage) return;
  if (!permission.canView) throw notFoundOrNoAccessError();
  throw forbiddenError();
}

async function loadLifecycleMemory(
  tx: Prisma.TransactionClient,
  familyId: string,
  memoryId: string,
): Promise<LifecycleMemory> {
  const memory = await tx.memory.findFirst({
    where: { id: memoryId, familyId },
    include: {
      publishedEdition: {
        select: {
          id: true,
          publishedRevision: true,
          audienceType: true,
          audienceGroupId: true,
          scenes: { select: { id: true } },
        },
      },
    },
  });
  if (!memory) throw notFoundOrNoAccessError();
  return memory;
}

export async function publishMemory(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memoryId: string;
  input: PublishMemoryInput;
  requestId: string;
}): Promise<MemoryDetailView> {
  const { db, actor, familyId, memoryId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(memoryId)) throw notFoundOrNoAccessError();
  await db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `memory:${memoryId}`);
    const access = await requireActiveFamilyMembership(tx, actor, familyId);
    const memory = await tx.memory.findFirst({
      where: { id: memoryId, familyId },
      include: {
        scenes: {
          include: {
            media: {
              select: {
                id: true,
                familyId: true,
                type: true,
                status: true,
                visibility: true,
                consentHold: true,
              },
            },
          },
          orderBy: [{ position: "asc" }, { id: "asc" }],
        },
        tags: { select: { memberId: true }, orderBy: { memberId: "asc" } },
        publishedEdition: {
          select: {
            id: true,
            publishedRevision: true,
            audienceType: true,
            audienceGroupId: true,
            scenes: { select: { id: true } },
          },
        },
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
    if (memory.status === "archived") {
      const permission = resolveLifecyclePermission({ memory, context });
      if (!permission.canView) throw notFoundOrNoAccessError();
      throw memoryArchivedError();
    }
    if (!context.canManageDraft) {
      if (memory.status === "draft") throw notFoundOrNoAccessError();
      throw forbiddenError();
    }
    if (memory.draftRevision !== input.expectedDraftRevision) {
      throw revisionConflictError();
    }

    const title = memory.title?.trim();
    if (!title) {
      throw validationFailedError([{ field: "title", code: "REQUIRED" }]);
    }
    if (memory.scenes.length === 0) {
      throw validationFailedError([{ field: "scenes", code: "REQUIRED" }]);
    }
    const audience = await assertMemoryAudienceAllowed({
      db: tx,
      familyId,
      creatorUserId: memory.creatorUserId,
      audience: audienceInputFromRow(memory),
    });
    const previousEdition = memory.publishedEdition;
    const requiresConfirm = previousEdition
      ? requiresExpansionConfirmation(
          {
            audienceType: previousEdition.audienceType,
            audienceGroupId: previousEdition.audienceGroupId,
          },
          {
            audienceType: audience.audienceType,
            audienceGroupId: audience.audienceGroupId,
          },
        )
      : false;
    if (requiresConfirm && input.confirmExpandAudience !== true) {
      throw publishConfirmRequiredError();
    }

    const requiredMediaIds = [
      ...new Set([
        ...memory.scenes.map((scene) => scene.mediaId),
        ...(memory.coverMediaId ? [memory.coverMediaId] : []),
      ]),
    ];
    const mediaRows =
      requiredMediaIds.length > 0
        ? await tx.media.findMany({
            where: { id: { in: requiredMediaIds } },
            select: {
              id: true,
              familyId: true,
              type: true,
              status: true,
              visibility: true,
              consentHold: true,
            },
          })
        : [];
    const mediaById = new Map(mediaRows.map((row) => [row.id, row]));
    const targetMemoryId = memory.id;
    async function assertPublishableMedia(mediaId: string, role: "cover" | "scene") {
      const row = mediaById.get(mediaId);
      if (
        !row ||
        row.familyId !== familyId ||
        row.status !== "ready" ||
        row.visibility === "hidden" ||
        row.consentHold
      ) {
        throw publishNotReadyError();
      }
      try {
        await assertMemoryMediaEligible({
          db: tx,
          familyId,
          memoryId: targetMemoryId,
          mediaId,
          role,
        });
      } catch (error) {
        if (error instanceof ApiError) {
          if (
            requiresConfirm &&
            error.fieldErrors?.some((fieldError) => fieldError.code === "INVALID_MEDIA_SOURCE")
          ) {
            throw audienceSourceNotAllowedError();
          }
          throw publishNotReadyError();
        }
        throw error;
      }
    }
    for (const scene of memory.scenes) {
      await assertPublishableMedia(scene.mediaId, "scene");
    }
    if (memory.coverMediaId) {
      await assertPublishableMedia(memory.coverMediaId, "cover");
    }

    const draftTagIds = memory.tags.map((tag) => tag.memberId);
    const activeMembers =
      draftTagIds.length > 0
        ? await tx.member.findMany({
            where: { id: { in: draftTagIds }, familyId, deletedAt: null },
            select: { id: true },
          })
        : [];
    const activeMemberIds = new Set(activeMembers.map((member) => member.id));
    const activeTagMemberIds = draftTagIds
      .filter((memberId) => activeMemberIds.has(memberId))
      .sort();

    const previousPublishedRevision = Math.max(
      previousEdition?.publishedRevision ?? 0,
      memory.publishedRevision ?? 0,
    );
    const nextPublishedRevision = previousPublishedRevision + 1;
    const now = new Date();

    if (previousEdition) {
      const oldSceneIds = previousEdition.scenes.map((scene) => scene.id);
      if (oldSceneIds.length > 0) {
        await tx.mediaReference.deleteMany({
          where: {
            ownerType: PUBLISHED_SCENE_OWNER_TYPE,
            ownerId: { in: oldSceneIds },
          },
        });
      }
      await tx.memoryPublishedEdition.delete({ where: { id: previousEdition.id } });
    }
    const edition = await tx.memoryPublishedEdition.create({
      data: {
        memoryId: memory.id,
        publishedRevision: nextPublishedRevision,
        title,
        description: memory.description,
        eventPrecision: memory.eventPrecision,
        eventYear: memory.eventYear,
        eventMonth: memory.eventMonth,
        eventDay: memory.eventDay,
        category: memory.category,
        theme: memory.theme,
        format: memory.format,
        audienceType: audience.audienceType,
        audienceGroupId: audience.audienceGroupId,
        coverMediaId: memory.coverMediaId,
        tagMemberIds: activeTagMemberIds,
        publishedAt: now,
      },
    });
    for (let index = 0; index < memory.scenes.length; index += 1) {
      const draftScene = memory.scenes[index];
      if (!draftScene) continue;
      const publishedScene = await tx.memoryPublishedScene.create({
        data: {
          editionId: edition.id,
          position: index,
          mediaId: draftScene.mediaId,
          text: draftScene.text,
        },
      });
      await tx.mediaReference.create({
        data: {
          mediaId: draftScene.mediaId,
          ownerType: PUBLISHED_SCENE_OWNER_TYPE,
          ownerId: publishedScene.id,
          slotKey: PUBLISHED_SCENE_SLOT_KEY,
        },
      });
    }
    const updated = await tx.memory.update({
      where: { id: memory.id },
      data: {
        status: "published",
        archivedFromStatus: null,
        archivedAt: null,
        publishedRevision: nextPublishedRevision,
        statusRevision: { increment: 1 },
      },
      select: { statusRevision: true },
    });
    await writeAuditEvent(tx, {
      action: MEMORY_AUDIT_ACTIONS.memoryPublish,
      actorUserId: access.actor.id,
      actorRoleSummary: roleSummary(access.membership),
      familyId,
      targetType: "memory",
      targetId: memory.id,
      outcome: "success",
      requestId,
      changeSummary: {
        status: "published",
        publishedRevisionBefore: previousEdition?.publishedRevision ?? memory.publishedRevision,
        publishedRevisionAfter: nextPublishedRevision,
        statusRevisionBefore: memory.statusRevision,
        statusRevisionAfter: updated.statusRevision,
        audienceType: audience.audienceType,
        expandedAudience: requiresConfirm,
        sceneCount: memory.scenes.length,
        tagCount: activeTagMemberIds.length,
      },
    });
  }, DB_TRANSACTION_OPTIONS);
  return getMemoryDetail({ db, actor, familyId, memoryId });
}

export async function unpublishMemory(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memoryId: string;
  input: MemoryLifecycleInput;
  requestId: string;
}): Promise<MemoryDetailView> {
  const { db, actor, familyId, memoryId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(memoryId)) throw notFoundOrNoAccessError();
  await db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `memory:${memoryId}`);
    const access = await requireActiveFamilyMembership(tx, actor, familyId);
    const memory = await loadLifecycleMemory(tx, familyId, memoryId);
    const context = await getMemoryAudienceContext({
      db: tx,
      membership: access.membership,
      memory,
      edition: memory.publishedEdition,
      actorUserId: access.actor.id,
    });
    if (memory.status === "archived") {
      const permission = resolveLifecyclePermission({ memory, context });
      if (!permission.canView) throw notFoundOrNoAccessError();
      throw memoryArchivedError();
    }
    if (memory.status !== "published") {
      const permission = resolveLifecyclePermission({ memory, context });
      if (!permission.canView) throw notFoundOrNoAccessError();
      throw stateConflictError("ความทรงจำนี้ยังไม่ได้เผยแพร่");
    }
    assertLifecyclePermission({
      canView: context.inLiveAudience,
      canManage: context.inLiveAudience && context.canManageDraft,
    });
    if (memory.statusRevision !== input.expectedStatusRevision) {
      throw revisionConflictError();
    }
    const updated = await tx.memory.update({
      where: { id: memory.id },
      data: { status: "draft", statusRevision: { increment: 1 } },
      select: { statusRevision: true },
    });
    await writeAuditEvent(tx, {
      action: MEMORY_AUDIT_ACTIONS.memoryUnpublish,
      actorUserId: access.actor.id,
      actorRoleSummary: roleSummary(access.membership),
      familyId,
      targetType: "memory",
      targetId: memory.id,
      outcome: "success",
      requestId,
      changeSummary: {
        statusBefore: "published",
        statusAfter: "draft",
        statusRevisionBefore: memory.statusRevision,
        statusRevisionAfter: updated.statusRevision,
      },
    });
  }, DB_TRANSACTION_OPTIONS);
  return getMemoryDetail({ db, actor, familyId, memoryId });
}

export async function archiveMemory(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memoryId: string;
  input: MemoryLifecycleInput;
  requestId: string;
}): Promise<MemoryDetailView> {
  const { db, actor, familyId, memoryId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(memoryId)) throw notFoundOrNoAccessError();
  await db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `memory:${memoryId}`);
    const access = await requireActiveFamilyMembership(tx, actor, familyId);
    const memory = await loadLifecycleMemory(tx, familyId, memoryId);
    const context = await getMemoryAudienceContext({
      db: tx,
      membership: access.membership,
      memory,
      edition: memory.publishedEdition,
      actorUserId: access.actor.id,
    });
    if (memory.status === "archived") {
      const permission = resolveLifecyclePermission({ memory, context });
      if (!permission.canView) throw notFoundOrNoAccessError();
      throw stateConflictError("ความทรงจำนี้เก็บเข้าคลังอยู่แล้ว");
    }
    const permission = resolveLifecyclePermission({ memory, context });
    assertLifecyclePermission(permission);
    if (memory.statusRevision !== input.expectedStatusRevision) {
      throw revisionConflictError();
    }
    const now = new Date();
    const updated = await tx.memory.update({
      where: { id: memory.id },
      data: {
        status: "archived",
        archivedFromStatus: memory.status,
        archivedAt: now,
        statusRevision: { increment: 1 },
      },
      select: { statusRevision: true },
    });
    await writeAuditEvent(tx, {
      action: MEMORY_AUDIT_ACTIONS.memoryArchive,
      actorUserId: access.actor.id,
      actorRoleSummary: roleSummary(access.membership),
      familyId,
      targetType: "memory",
      targetId: memory.id,
      outcome: "success",
      requestId,
      changeSummary: {
        fromStatus: memory.status,
        status: "archived",
        statusRevisionBefore: memory.statusRevision,
        statusRevisionAfter: updated.statusRevision,
      },
    });
  }, DB_TRANSACTION_OPTIONS);
  return getMemoryDetail({ db, actor, familyId, memoryId });
}

export async function unarchiveMemory(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memoryId: string;
  input: MemoryLifecycleInput;
  requestId: string;
}): Promise<MemoryDetailView> {
  const { db, actor, familyId, memoryId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(memoryId)) throw notFoundOrNoAccessError();
  await db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `memory:${memoryId}`);
    const access = await requireActiveFamilyMembership(tx, actor, familyId);
    const memory = await loadLifecycleMemory(tx, familyId, memoryId);
    const context = await getMemoryAudienceContext({
      db: tx,
      membership: access.membership,
      memory,
      edition: memory.publishedEdition,
      actorUserId: access.actor.id,
    });
    if (memory.status !== "archived") {
      const permission = resolveLifecyclePermission({ memory, context });
      if (!permission.canView) throw notFoundOrNoAccessError();
      throw stateConflictError("ความทรงจำนี้ไม่ได้อยู่ในคลัง");
    }
    const permission = resolveLifecyclePermission({ memory, context });
    assertLifecyclePermission(permission);
    if (memory.statusRevision !== input.expectedStatusRevision) {
      throw revisionConflictError();
    }
    const nextStatus = memory.archivedFromStatus === "published" ? "published" : "draft";
    const updated = await tx.memory.update({
      where: { id: memory.id },
      data: {
        status: nextStatus,
        archivedFromStatus: null,
        archivedAt: null,
        statusRevision: { increment: 1 },
      },
      select: { statusRevision: true },
    });
    await writeAuditEvent(tx, {
      action: MEMORY_AUDIT_ACTIONS.memoryUnarchive,
      actorUserId: access.actor.id,
      actorRoleSummary: roleSummary(access.membership),
      familyId,
      targetType: "memory",
      targetId: memory.id,
      outcome: "success",
      requestId,
      changeSummary: {
        fromStatus: "archived",
        toStatus: nextStatus,
        statusRevisionBefore: memory.statusRevision,
        statusRevisionAfter: updated.statusRevision,
      },
    });
  }, DB_TRANSACTION_OPTIONS);
  return getMemoryDetail({ db, actor, familyId, memoryId });
}

export async function assertMemoryPublishReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memoryId: string;
}): Promise<void> {
  const { db, actor, familyId, memoryId } = params;
  if (!isUuid(familyId) || !isUuid(memoryId)) throw notFoundOrNoAccessError();
  const access = await requireActiveFamilyMembership(db, actor, familyId);
  const memory = await db.memory.findFirst({
    where: { id: memoryId, familyId },
    include: { publishedEdition: { select: { audienceType: true, audienceGroupId: true } } },
  });
  if (!memory || memory.status === "archived") throw notFoundOrNoAccessError();
  const context = await getMemoryAudienceContext({
    db,
    membership: access.membership,
    memory,
    edition: memory.publishedEdition,
    actorUserId: access.actor.id,
  });
  if (!context.canManageDraft) throw notFoundOrNoAccessError();
}

export async function assertMemoryLifecycleReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memoryId: string;
}): Promise<void> {
  const { db, actor, familyId, memoryId } = params;
  if (!isUuid(familyId) || !isUuid(memoryId)) throw notFoundOrNoAccessError();
  const access = await requireActiveFamilyMembership(db, actor, familyId);
  const memory = await db.memory.findFirst({
    where: { id: memoryId, familyId },
    include: { publishedEdition: { select: { audienceType: true, audienceGroupId: true } } },
  });
  if (!memory) throw notFoundOrNoAccessError();
  const context = await getMemoryAudienceContext({
    db,
    membership: access.membership,
    memory,
    edition: memory.publishedEdition,
    actorUserId: access.actor.id,
  });
  const permission = resolveLifecyclePermission({ memory, context });
  if (!permission.canView || !context.canManageDraft) throw notFoundOrNoAccessError();
}
