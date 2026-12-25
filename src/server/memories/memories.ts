import type { Media, Memory, Membership, PrismaClient, User } from "@/generated/prisma/client";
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

function roleSummary(membership: Membership): string {
  return membership.roles[0] ?? "family_member";
}

function audienceInputFromRow(memory: Memory): MemoryAudienceInput {
  if (memory.audienceType === "group" && memory.audienceGroupId) {
    return { type: "group", groupId: memory.audienceGroupId };
  }
  return "family";
}

export function projectMemory(memory: Memory): MemoryView {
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
    createdAt: memory.createdAt.toISOString(),
    updatedAt: memory.updatedAt.toISOString(),
  };
}

type MemoryAccessDb = Pick<PrismaClient, "groupMembership">;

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

async function resolveMemoryAccess(params: {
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

async function assertCoverMediaEligible(params: {
  db: Pick<PrismaClient, "media">;
  familyId: string;
  mediaId: string;
}): Promise<Pick<Media, "id">> {
  const media = await params.db.media.findUnique({
    where: { id: params.mediaId },
    select: { id: true, familyId: true, visibility: true, consentHold: true },
  });
  if (!media || media.familyId !== params.familyId) {
    throw validationFailedError([{ field: "coverMediaId", code: "INVALID_MEDIA" }]);
  }
  if (media.visibility === "hidden") {
    throw validationFailedError([{ field: "coverMediaId", code: "MEDIA_HIDDEN" }]);
  }
  if (media.consentHold) {
    throw validationFailedError([{ field: "coverMediaId", code: "MEDIA_CONSENT_HOLD" }]);
  }
  return media;
}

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
        ? await assertCoverMediaEligible({ db: tx, familyId, mediaId: input.coverMediaId })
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
  const memory = await db.memory.findFirst({ where: { id: memoryId, familyId } });
  if (!memory) throw notFoundOrNoAccessError();
  const permission = await resolveMemoryAccess({
    db,
    membership: access.membership,
    memory,
    actorUserId: access.actor.id,
  });
  if (!permission.canView) throw notFoundOrNoAccessError();
  return projectMemory(memory);
}

/**
 * Updates working draft metadata (title, description, event date, catalog
 * fields, audience, cover) with expectedDraftRevision + audit. Scenes, tags,
 * publish and lifecycle transitions are added in later IT-015 slices.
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
              await assertCoverMediaEligible({
                db: tx,
                familyId,
                mediaId: input.coverMediaId,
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
    return projectMemory(updated);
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
