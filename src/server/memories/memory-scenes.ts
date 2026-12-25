import type { Memory, MemoryScene, Prisma, PrismaClient, User } from "@/generated/prisma/client";
import { MEMORY_AUDIT_ACTIONS, MEMORY_LIMITS } from "@/domain/constants/memories";
import type {
  AddMemorySceneInput,
  DeleteMemorySceneInput,
  MemoryView,
  ReorderMemoryScenesInput,
  UpdateMemorySceneInput,
} from "@/domain/schemas/memory";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { requireActiveFamilyMembership } from "@/server/families/family-access";
import {
  forbiddenError,
  notFoundOrNoAccessError,
  revisionConflictError,
  stateConflictError,
  validationFailedError,
} from "@/server/http/api-errors";
import { resolveMemoryAccess } from "./memory-access";
import { assertMemoryMediaEligible } from "./memory-media-eligibility";
import { memoryWithScenesInclude, projectMemoryWithScenes } from "./memories";

type SceneWithMedia = MemoryScene & { media: { type: "image" | "video" } };

const MEMORY_DRAFT_SCENE_OWNER_TYPE = "memory_draft_scene";
const MEMORY_DRAFT_SCENE_SLOT_KEY = "media";

function roleSummary(membership: { roles: readonly string[] }): string {
  return membership.roles[0] ?? "family_member";
}

async function requireSceneEditContext(params: {
  tx: Prisma.TransactionClient;
  actor: User;
  familyId: string;
  memoryId: string;
}): Promise<{
  access: Awaited<ReturnType<typeof requireActiveFamilyMembership>>;
  memory: Memory;
}> {
  const { tx, actor, familyId, memoryId } = params;
  await acquireTransactionAdvisoryLock(tx, `memory:${memoryId}`);
  const access = await requireActiveFamilyMembership(tx, actor, familyId);
  const memory = await tx.memory.findFirst({ where: { id: memoryId, familyId } });
  if (!memory) throw notFoundOrNoAccessError();
  const permission = await resolveMemoryAccess({
    db: tx,
    membership: access.membership,
    memory,
    actorUserId: access.actor.id,
  });
  if (memory.status === "archived") {
    if (!permission.canView) throw notFoundOrNoAccessError();
    throw stateConflictError("ความทรงจำที่เก็บเข้าคลังอ่านได้อย่างเดียว");
  }
  if (!permission.canEditDraft) {
    if (memory.status === "draft") throw notFoundOrNoAccessError();
    throw forbiddenError();
  }
  return { access, memory };
}

async function loadScenes(
  tx: Prisma.TransactionClient,
  memoryId: string,
): Promise<SceneWithMedia[]> {
  return tx.memoryScene.findMany({
    where: { memoryId },
    include: { media: { select: { type: true } } },
    orderBy: [{ position: "asc" }, { id: "asc" }],
  });
}

async function refreshMemoryView(
  tx: Prisma.TransactionClient,
  memoryId: string,
): Promise<MemoryView> {
  const memory = await tx.memory.findUniqueOrThrow({
    where: { id: memoryId },
    include: memoryWithScenesInclude,
  });
  return projectMemoryWithScenes(memory);
}

function assertSceneMediaCaps(params: {
  scenes: readonly SceneWithMedia[];
  mediaType: "image" | "video";
  excludeSceneId?: string;
}): void {
  const others = params.scenes.filter((scene) => scene.id !== params.excludeSceneId);
  const imageCount = others.filter((scene) => scene.media.type === "image").length;
  const videoCount = others.filter((scene) => scene.media.type === "video").length;
  if (params.mediaType === "image" && imageCount >= MEMORY_LIMITS.imageScenesMax) {
    throw validationFailedError([{ field: "mediaId", code: "MEDIA_CAP_REACHED" }]);
  }
  if (params.mediaType === "video" && videoCount >= MEMORY_LIMITS.videoScenesMax) {
    throw validationFailedError([{ field: "mediaId", code: "MEDIA_CAP_REACHED" }]);
  }
}

async function resolveSceneMedia(params: {
  tx: Prisma.TransactionClient;
  actor: User;
  familyId: string;
  memoryId: string;
  input: Pick<AddMemorySceneInput, "mediaId" | "uploadId">;
}): Promise<Awaited<ReturnType<typeof assertMemoryMediaEligible>>> {
  const { tx, actor, familyId, memoryId, input } = params;
  if (input.uploadId !== undefined) {
    const upload = await tx.mediaUpload.findFirst({
      where: {
        id: input.uploadId,
        familyId,
        uploaderId: actor.id,
        contextType: "memory_draft",
        contextId: memoryId,
      },
      select: { id: true, mediaId: true, purpose: true },
    });
    if (
      !upload ||
      (upload.purpose !== "memory_scene_image" && upload.purpose !== "memory_scene_video")
    ) {
      throw validationFailedError([{ field: "uploadId", code: "INVALID_UPLOAD" }]);
    }
    if (!upload.mediaId) {
      throw validationFailedError([{ field: "uploadId", code: "SOURCE_NOT_READY" }]);
    }
    return assertMemoryMediaEligible({
      db: tx,
      familyId,
      memoryId,
      mediaId: upload.mediaId,
      role: "scene",
    });
  }
  if (!input.mediaId) {
    throw validationFailedError([{ field: "mediaId", code: "INVALID_MEDIA" }]);
  }
  return assertMemoryMediaEligible({
    db: tx,
    familyId,
    memoryId,
    mediaId: input.mediaId,
    role: "scene",
  });
}

async function syncSceneMediaReference(
  tx: Prisma.TransactionClient,
  sceneId: string,
  mediaId: string,
): Promise<void> {
  await tx.mediaReference.deleteMany({
    where: { ownerType: MEMORY_DRAFT_SCENE_OWNER_TYPE, ownerId: sceneId },
  });
  await tx.mediaReference.create({
    data: {
      mediaId,
      ownerType: MEMORY_DRAFT_SCENE_OWNER_TYPE,
      ownerId: sceneId,
      slotKey: MEMORY_DRAFT_SCENE_SLOT_KEY,
    },
  });
}

async function savePositions(
  tx: Prisma.TransactionClient,
  orderedSceneIds: readonly string[],
): Promise<void> {
  for (let index = 0; index < orderedSceneIds.length; index += 1) {
    const sceneId = orderedSceneIds[index];
    if (!sceneId) continue;
    await tx.memoryScene.update({
      where: { id: sceneId },
      data: { position: index },
    });
  }
}

export async function addMemoryScene(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memoryId: string;
  input: AddMemorySceneInput;
  requestId: string;
}): Promise<MemoryView> {
  const { db, actor, familyId, memoryId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(memoryId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    const { access, memory } = await requireSceneEditContext({ tx, actor, familyId, memoryId });
    if (memory.draftRevision !== input.expectedDraftRevision) {
      throw revisionConflictError();
    }
    const scenes = await loadScenes(tx, memoryId);
    const media = await resolveSceneMedia({ tx, actor: access.actor, familyId, memoryId, input });
    assertSceneMediaCaps({ scenes, mediaType: media.type });
    const insertAt = input.position === undefined ? scenes.length : input.position;
    if (insertAt > scenes.length) {
      throw validationFailedError([{ field: "position", code: "OUT_OF_RANGE" }]);
    }
    const shiftedIds = scenes
      .filter((scene) => scene.position >= insertAt)
      .map((scene) => scene.id);
    for (const scene of scenes) {
      if (scene.position >= insertAt) {
        await tx.memoryScene.update({
          where: { id: scene.id },
          data: { position: scene.position + 1 },
        });
      }
    }
    const created = await tx.memoryScene.create({
      data: {
        memoryId,
        position: insertAt,
        mediaId: media.id,
        text: input.text ?? null,
      },
    });
    await syncSceneMediaReference(tx, created.id, media.id);
    const updatedMemory = await tx.memory.update({
      where: { id: memoryId },
      data: { draftRevision: { increment: 1 } },
      select: { draftRevision: true },
    });
    await writeAuditEvent(tx, {
      action: MEMORY_AUDIT_ACTIONS.memorySceneAdd,
      actorUserId: access.actor.id,
      actorRoleSummary: roleSummary(access.membership),
      familyId,
      targetType: "memory",
      targetId: memoryId,
      outcome: "success",
      requestId,
      changeSummary: {
        sceneId: created.id,
        mediaId: media.id,
        mediaType: media.type,
        position: insertAt,
        shiftedSceneCount: shiftedIds.length,
        draftRevisionBefore: memory.draftRevision,
        draftRevisionAfter: updatedMemory.draftRevision,
      },
    });
    return refreshMemoryView(tx, memoryId);
  }, DB_TRANSACTION_OPTIONS);
}

export async function updateMemoryScene(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memoryId: string;
  sceneId: string;
  input: UpdateMemorySceneInput;
  requestId: string;
}): Promise<MemoryView> {
  const { db, actor, familyId, memoryId, sceneId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(memoryId) || !isUuid(sceneId)) {
    throw notFoundOrNoAccessError();
  }
  return db.$transaction(async (tx) => {
    const { access, memory } = await requireSceneEditContext({ tx, actor, familyId, memoryId });
    if (memory.draftRevision !== input.expectedDraftRevision) {
      throw revisionConflictError();
    }
    const scenes = await loadScenes(tx, memoryId);
    const scene = scenes.find((item) => item.id === sceneId);
    if (!scene) throw notFoundOrNoAccessError();
    const media =
      input.mediaId !== undefined
        ? await assertMemoryMediaEligible({
            db: tx,
            familyId,
            memoryId,
            mediaId: input.mediaId,
            role: "scene",
          })
        : null;
    if (media) {
      assertSceneMediaCaps({ scenes, mediaType: media.type, excludeSceneId: sceneId });
    }
    if (input.position !== undefined && input.position >= scenes.length) {
      throw validationFailedError([{ field: "position", code: "OUT_OF_RANGE" }]);
    }
    const order = scenes.map((item) => item.id);
    if (input.position !== undefined) {
      const fromIndex = order.indexOf(sceneId);
      const [moved] = order.splice(fromIndex, 1);
      if (moved) order.splice(input.position, 0, moved);
    }
    await tx.memoryScene.update({
      where: { id: sceneId },
      data: {
        ...(media ? { mediaId: media.id } : {}),
        ...(input.text !== undefined ? { text: input.text } : {}),
      },
    });
    if (media) await syncSceneMediaReference(tx, sceneId, media.id);
    if (input.position !== undefined) await savePositions(tx, order);
    const updatedMemory = await tx.memory.update({
      where: { id: memoryId },
      data: { draftRevision: { increment: 1 } },
      select: { draftRevision: true },
    });
    const changedFields = Object.entries(input)
      .filter(([key, value]) => key !== "expectedDraftRevision" && value !== undefined)
      .map(([key]) => key);
    await writeAuditEvent(tx, {
      action: MEMORY_AUDIT_ACTIONS.memorySceneUpdate,
      actorUserId: access.actor.id,
      actorRoleSummary: roleSummary(access.membership),
      familyId,
      targetType: "memory",
      targetId: memoryId,
      outcome: "success",
      requestId,
      changeSummary: {
        sceneId,
        fields: changedFields,
        mediaId: media?.id ?? scene.mediaId,
        mediaType: media?.type ?? scene.media.type,
        position: input.position ?? scene.position,
        draftRevisionBefore: memory.draftRevision,
        draftRevisionAfter: updatedMemory.draftRevision,
      },
    });
    return refreshMemoryView(tx, memoryId);
  }, DB_TRANSACTION_OPTIONS);
}

export async function deleteMemoryScene(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memoryId: string;
  sceneId: string;
  input: DeleteMemorySceneInput;
  requestId: string;
}): Promise<MemoryView> {
  const { db, actor, familyId, memoryId, sceneId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(memoryId) || !isUuid(sceneId)) {
    throw notFoundOrNoAccessError();
  }
  return db.$transaction(async (tx) => {
    const { access, memory } = await requireSceneEditContext({ tx, actor, familyId, memoryId });
    if (memory.draftRevision !== input.expectedDraftRevision) {
      throw revisionConflictError();
    }
    const scenes = await loadScenes(tx, memoryId);
    const scene = scenes.find((item) => item.id === sceneId);
    if (!scene) throw notFoundOrNoAccessError();
    await tx.mediaReference.deleteMany({
      where: { ownerType: MEMORY_DRAFT_SCENE_OWNER_TYPE, ownerId: sceneId },
    });
    await tx.memoryScene.delete({ where: { id: sceneId } });
    const remainingOrder = scenes.filter((item) => item.id !== sceneId).map((item) => item.id);
    await savePositions(tx, remainingOrder);
    const updatedMemory = await tx.memory.update({
      where: { id: memoryId },
      data: { draftRevision: { increment: 1 } },
      select: { draftRevision: true },
    });
    await writeAuditEvent(tx, {
      action: MEMORY_AUDIT_ACTIONS.memorySceneDelete,
      actorUserId: access.actor.id,
      actorRoleSummary: roleSummary(access.membership),
      familyId,
      targetType: "memory",
      targetId: memoryId,
      outcome: "success",
      requestId,
      changeSummary: {
        sceneId,
        mediaId: scene.mediaId,
        draftRevisionBefore: memory.draftRevision,
        draftRevisionAfter: updatedMemory.draftRevision,
      },
    });
    return refreshMemoryView(tx, memoryId);
  }, DB_TRANSACTION_OPTIONS);
}

export async function reorderMemoryScenes(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memoryId: string;
  input: ReorderMemoryScenesInput;
  requestId: string;
}): Promise<MemoryView> {
  const { db, actor, familyId, memoryId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(memoryId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    const { access, memory } = await requireSceneEditContext({ tx, actor, familyId, memoryId });
    if (memory.draftRevision !== input.expectedDraftRevision) {
      throw revisionConflictError();
    }
    const scenes = await loadScenes(tx, memoryId);
    const existingIds = new Set(scenes.map((scene) => scene.id));
    const providedIds = input.orderedSceneIds;
    const isExactPermutation =
      providedIds.length === scenes.length &&
      providedIds.every((id) => existingIds.has(id)) &&
      new Set(providedIds).size === providedIds.length;
    if (!isExactPermutation) {
      throw validationFailedError([{ field: "orderedSceneIds", code: "INVALID_PERMUTATION" }]);
    }
    await savePositions(tx, providedIds);
    const updatedMemory = await tx.memory.update({
      where: { id: memoryId },
      data: { draftRevision: { increment: 1 } },
      select: { draftRevision: true },
    });
    await writeAuditEvent(tx, {
      action: MEMORY_AUDIT_ACTIONS.memorySceneReorder,
      actorUserId: access.actor.id,
      actorRoleSummary: roleSummary(access.membership),
      familyId,
      targetType: "memory",
      targetId: memoryId,
      outcome: "success",
      requestId,
      changeSummary: {
        sceneCount: providedIds.length,
        draftRevisionBefore: memory.draftRevision,
        draftRevisionAfter: updatedMemory.draftRevision,
      },
    });
    return refreshMemoryView(tx, memoryId);
  }, DB_TRANSACTION_OPTIONS);
}

export async function assertMemorySceneMutationReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memoryId: string;
}): Promise<void> {
  const { db, actor, familyId, memoryId } = params;
  if (!isUuid(familyId) || !isUuid(memoryId)) throw notFoundOrNoAccessError();
  const access = await requireActiveFamilyMembership(db, actor, familyId);
  const memory = await db.memory.findFirst({ where: { id: memoryId, familyId } });
  if (!memory) throw notFoundOrNoAccessError();
  const permission = await resolveMemoryAccess({
    db,
    membership: access.membership,
    memory,
    actorUserId: access.actor.id,
  });
  if (!permission.canEditDraft) throw notFoundOrNoAccessError();
}
