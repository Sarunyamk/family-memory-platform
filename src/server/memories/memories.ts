import type {
  Media,
  Memory,
  MemoryScene,
  Membership,
  Prisma,
  PrismaClient,
  User,
} from "@/generated/prisma/client";
import { MEMORY_AUDIT_ACTIONS, MEMORY_DEFAULTS } from "@/domain/constants/memories";
import {
  normalizeMemoryAudience,
  normalizeMemoryEventDate,
  toMemoryAudienceView,
  toMemoryEventDateView,
  type CreateMemoryInput,
  type MemoryAudienceInput,
  type MemoryView,
  type UpdateMemoryDraftInput,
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
import { assertQuotaAllowsNewItem } from "@/server/quotas/quotas";
import { resolveMemoryAccess } from "./memory-access";
import { assertMemoryMediaEligible } from "./memory-media-eligibility";

export const memoryWithScenesInclude = {
  scenes: {
    include: { media: { select: { type: true } } },
    orderBy: [{ position: "asc" }, { id: "asc" }],
  },
} satisfies Prisma.MemoryInclude;

export type MemoryWithScenes = Prisma.MemoryGetPayload<{
  include: typeof memoryWithScenesInclude;
}>;

export type MemorySceneProjectionRow = Pick<MemoryScene, "id" | "position" | "mediaId" | "text"> & {
  media: { type: "image" | "video" };
};

function roleSummary(membership: Membership): string {
  return membership.roles[0] ?? "family_member";
}

function audienceInputFromRow(memory: Memory): MemoryAudienceInput {
  if (memory.audienceType === "group" && memory.audienceGroupId) {
    return { type: "group", groupId: memory.audienceGroupId };
  }
  return "family";
}

export function projectMemory(
  memory: Memory,
  scenes: readonly MemorySceneProjectionRow[] = [],
): MemoryView {
  return {
    memoryId: memory.id,
    familyId: memory.familyId,
    creatorUserId: memory.creatorUserId,
    title: memory.title,
    description: memory.description,
    eventDate: toMemoryEventDateView(memory),
    category: memory.category as MemoryView["category"],
    theme: memory.theme as MemoryView["theme"],
    format: memory.format as MemoryView["format"],
    audience: toMemoryAudienceView(memory),
    coverMediaId: memory.coverMediaId,
    status: memory.status as MemoryView["status"],
    draftRevision: memory.draftRevision,
    publishedRevision: memory.publishedRevision,
    statusRevision: memory.statusRevision,
    scenes: [...scenes]
      .sort((a, b) => a.position - b.position || a.id.localeCompare(b.id))
      .map((scene) => ({
        sceneId: scene.id,
        position: scene.position,
        mediaId: scene.mediaId,
        mediaType: scene.media.type,
        text: scene.text,
      })),
    createdAt: memory.createdAt.toISOString(),
    updatedAt: memory.updatedAt.toISOString(),
  };
}

export function projectMemoryWithScenes(memory: MemoryWithScenes): MemoryView {
  return projectMemory(memory, memory.scenes);
}

async function assertMemoryAudienceAllowed(params: {
  db: Pick<PrismaClient, "group" | "groupMembership">;
  familyId: string;
  creatorUserId: string;
  audience: MemoryAudienceInput;
}): Promise<{ audienceType: "family" | "group"; audienceGroupId: string | null }> {
  const normalized = normalizeMemoryAudience(params.audience);
  if (normalized.audienceType === "family" || !normalized.audienceGroupId) {
    return normalized;
  }
  const group = await params.db.group.findFirst({
    where: { id: normalized.audienceGroupId, familyId: params.familyId },
    select: { id: true },
  });
  if (!group) {
    throw validationFailedError([{ field: "audience", code: "GROUP_NOT_FOUND" }]);
  }
  const member = await params.db.groupMembership.findUnique({
    where: {
      groupId_userId: { groupId: group.id, userId: params.creatorUserId },
    },
    select: { id: true },
  });
  if (!member) {
    throw validationFailedError([{ field: "audience", code: "CREATOR_NOT_IN_GROUP" }]);
  }
  return { audienceType: "group", audienceGroupId: group.id };
}

export type MemoryCoverMedia = Pick<Media, "id">;

/**
 * Creates a working draft Memory for any active Family member (Viewer
 * included). Quota count enforcement, audience group validation, and audit
 * commit in the same transaction as the draft row.
 */
export async function createMemoryDraft(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  input: CreateMemoryInput;
  requestId: string;
}): Promise<MemoryView> {
  const { db, actor, familyId, input, requestId } = params;
  if (!isUuid(familyId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    const access = await requireActiveFamilyMembership(tx, actor, familyId);
    await assertQuotaAllowsNewItem({
      tx,
      familyId,
      userId: access.actor.id,
      feature: "memories",
    });
    const audience = await assertMemoryAudienceAllowed({
      db: tx,
      familyId,
      creatorUserId: access.actor.id,
      audience: input.audience ?? "family",
    });
    const coverMedia =
      input.coverMediaId !== undefined && input.coverMediaId !== null
        ? await assertMemoryMediaEligible({
            db: tx,
            familyId,
            memoryId: null,
            mediaId: input.coverMediaId,
            role: "cover",
          })
        : null;
    const eventDate = normalizeMemoryEventDate(input.eventDate);
    const created = await tx.memory.create({
      data: {
        familyId,
        creatorUserId: access.actor.id,
        title: input.title ?? null,
        description: input.description ?? null,
        ...eventDate,
        category: input.category ?? MEMORY_DEFAULTS.category,
        theme: input.theme ?? MEMORY_DEFAULTS.theme,
        format: input.format ?? MEMORY_DEFAULTS.format,
        audienceType: audience.audienceType,
        audienceGroupId: audience.audienceGroupId,
        coverMediaId: coverMedia?.id ?? null,
        status: "draft",
        draftRevision: 1,
        statusRevision: 1,
      },
    });
    await writeAuditEvent(tx, {
      action: MEMORY_AUDIT_ACTIONS.memoryCreate,
      actorUserId: access.actor.id,
      actorRoleSummary: roleSummary(access.membership),
      familyId,
      targetType: "memory",
      targetId: created.id,
      outcome: "success",
      requestId,
      changeSummary: {
        status: created.status,
        draftRevision: created.draftRevision,
        category: created.category,
        theme: created.theme,
        format: created.format,
        audienceType: created.audienceType,
        audienceGroupId: created.audienceGroupId,
        eventPrecision: created.eventPrecision,
        hasTitle: created.title !== null,
        hasDescription: created.description !== null,
        coverMediaId: created.coverMediaId,
      },
    });
    return projectMemory(created);
  }, DB_TRANSACTION_OPTIONS);
}

/**
 * Reads a Memory for an active Family member. Drafts are visible only to the
 * creator and Family Owners who still pass the draft audience scope; published
 * and archived memories follow the current audience (no Family Owner bypass).
 */
export async function getMemoryDetail(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memoryId: string;
}): Promise<MemoryView> {
  const { db, actor, familyId, memoryId } = params;
  if (!isUuid(familyId) || !isUuid(memoryId)) throw notFoundOrNoAccessError();
  const access = await requireActiveFamilyMembership(db, actor, familyId);
  const memory = await db.memory.findFirst({
    where: { id: memoryId, familyId },
    include: memoryWithScenesInclude,
  });
  if (!memory) throw notFoundOrNoAccessError();
  const permission = await resolveMemoryAccess({
    db,
    membership: access.membership,
    memory,
    actorUserId: access.actor.id,
  });
  if (!permission.canView) throw notFoundOrNoAccessError();
  return projectMemoryWithScenes(memory);
}

/**
 * Updates working draft metadata (title, description, event date, catalog
 * fields, audience, cover) with expectedDraftRevision + audit.
 */
export async function updateMemoryDraft(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memoryId: string;
  input: UpdateMemoryDraftInput;
  requestId: string;
}): Promise<MemoryView> {
  const { db, actor, familyId, memoryId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(memoryId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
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
    if (memory.draftRevision !== input.expectedDraftRevision) {
      throw revisionConflictError();
    }

    const audience =
      input.audience !== undefined
        ? await assertMemoryAudienceAllowed({
            db: tx,
            familyId,
            creatorUserId: memory.creatorUserId,
            audience: input.audience,
          })
        : await assertMemoryAudienceAllowed({
            db: tx,
            familyId,
            creatorUserId: memory.creatorUserId,
            audience: audienceInputFromRow(memory),
          });
    const coverMediaId =
      input.coverMediaId === undefined
        ? undefined
        : input.coverMediaId === null
          ? null
          : (
              await assertMemoryMediaEligible({
                db: tx,
                familyId,
                memoryId: memory.id,
                mediaId: input.coverMediaId,
                role: "cover",
              })
            ).id;
    const eventDate =
      input.eventDate !== undefined ? normalizeMemoryEventDate(input.eventDate) : undefined;
    const changedFields = Object.entries(input)
      .filter(([key, value]) => key !== "expectedDraftRevision" && value !== undefined)
      .map(([key]) => key);

    const updated = await tx.memory.update({
      where: { id: memory.id },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(eventDate ?? {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.theme !== undefined ? { theme: input.theme } : {}),
        ...(input.format !== undefined ? { format: input.format } : {}),
        ...(input.audience !== undefined
          ? {
              audienceType: audience.audienceType,
              audienceGroupId: audience.audienceGroupId,
            }
          : {}),
        ...(coverMediaId !== undefined ? { coverMediaId } : {}),
        draftRevision: { increment: 1 },
      },
      include: memoryWithScenesInclude,
    });
    await writeAuditEvent(tx, {
      action: MEMORY_AUDIT_ACTIONS.memoryDraftUpdate,
      actorUserId: access.actor.id,
      actorRoleSummary: roleSummary(access.membership),
      familyId,
      targetType: "memory",
      targetId: updated.id,
      outcome: "success",
      requestId,
      changeSummary: {
        fields: changedFields,
        status: updated.status,
        draftRevisionBefore: memory.draftRevision,
        draftRevisionAfter: updated.draftRevision,
      },
    });
    return projectMemoryWithScenes(updated);
  }, DB_TRANSACTION_OPTIONS);
}

export async function assertMemoryCreateReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memoryId: string;
}): Promise<void> {
  const { db, actor, familyId, memoryId } = params;
  if (!isUuid(familyId) || !isUuid(memoryId)) throw notFoundOrNoAccessError();
  const access = await requireActiveFamilyMembership(db, actor, familyId);
  const memory = await db.memory.findFirst({
    where: { id: memoryId, familyId, creatorUserId: access.actor.id },
    select: { id: true },
  });
  if (!memory) throw notFoundOrNoAccessError();
}

export async function assertMemoryDraftUpdateReplayAccess(params: {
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
