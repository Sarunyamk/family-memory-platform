import type { PrismaClient, User } from "@/generated/prisma/client";
import { MEMORY_AUDIT_ACTIONS } from "@/domain/constants/memories";
import { isMemoryRetagBlocked } from "@/domain/memories/tag-guard";
import type {
  GrantMemoryTagConsentInput,
  MemoryDetailView,
  MemoryTagConsentView,
  SelfUntagMemoryInput,
} from "@/domain/schemas/memory";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { requireActiveFamilyMembership } from "@/server/families/family-access";
import {
  notFoundOrNoAccessError,
  revisionConflictError,
  stateConflictError,
} from "@/server/http/api-errors";
import { getMemoryAudienceContext } from "./memory-access";
import { getMemoryDetail } from "./memory-read";

function roleSummary(membership: { roles: readonly string[] }): string {
  return membership.roles[0] ?? "family_member";
}

function resolveCurrentVisibility(
  memory: {
    status: "draft" | "published" | "archived";
    archivedFromStatus: "draft" | "published" | "archived" | null;
  },
  context: Awaited<ReturnType<typeof getMemoryAudienceContext>>,
): { canView: boolean; archived: boolean } {
  if (memory.status === "draft") return { canView: context.canManageDraft, archived: false };
  if (memory.status === "published") return { canView: context.inLiveAudience, archived: false };
  return {
    canView:
      memory.archivedFromStatus === "published" ? context.inLiveAudience : context.canManageDraft,
    archived: true,
  };
}

export async function selfUntagMemory(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memoryId: string;
  input: SelfUntagMemoryInput;
  requestId: string;
}): Promise<MemoryDetailView> {
  const { db, actor, familyId, memoryId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(memoryId) || !isUuid(input.memberId)) {
    throw notFoundOrNoAccessError();
  }
  await db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `memory:${memoryId}`);
    const access = await requireActiveFamilyMembership(tx, actor, familyId);
    const member = await tx.member.findFirst({
      where: { id: input.memberId, familyId, deletedAt: null },
      select: { id: true, ownerUserId: true },
    });
    if (!member || member.ownerUserId !== access.actor.id) {
      throw notFoundOrNoAccessError();
    }
    const memory = await tx.memory.findFirst({
      where: { id: memoryId, familyId },
      include: {
        publishedEdition: {
          select: { id: true, tagMemberIds: true, audienceType: true, audienceGroupId: true },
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
    const visibility = resolveCurrentVisibility(memory, context);
    if (!visibility.canView) throw notFoundOrNoAccessError();
    if (visibility.archived) {
      throw stateConflictError("ความทรงจำที่เก็บเข้าคลังอ่านได้อย่างเดียว");
    }
    if (
      input.expectedDraftRevision !== undefined &&
      memory.draftRevision !== input.expectedDraftRevision
    ) {
      throw revisionConflictError();
    }
    const draftTag = await tx.memoryTag.findUnique({
      where: { memoryId_memberId: { memoryId: memory.id, memberId: member.id } },
    });
    const editionHasTag =
      memory.status === "published" &&
      Boolean(memory.publishedEdition?.tagMemberIds.includes(member.id));
    if (!draftTag && !editionHasTag) return;

    if (draftTag) {
      await tx.memoryTag.delete({ where: { id: draftTag.id } });
    }
    if (editionHasTag && memory.publishedEdition) {
      await tx.memoryPublishedEdition.update({
        where: { id: memory.publishedEdition.id },
        data: {
          tagMemberIds: memory.publishedEdition.tagMemberIds.filter(
            (tagMemberId) => tagMemberId !== member.id,
          ),
        },
      });
    }
    const now = new Date();
    await tx.memoryTagGuard.upsert({
      where: { memoryId_memberId: { memoryId: memory.id, memberId: member.id } },
      create: {
        memoryId: memory.id,
        memberId: member.id,
        selfUntaggedAt: now,
        reconsentedAt: null,
        reconsentedByUserId: null,
      },
      update: {
        selfUntaggedAt: now,
        reconsentedAt: null,
        reconsentedByUserId: null,
      },
    });
    const updatedMemory = await tx.memory.update({
      where: { id: memory.id },
      data: { draftRevision: { increment: 1 } },
      select: { draftRevision: true },
    });
    await writeAuditEvent(tx, {
      action: MEMORY_AUDIT_ACTIONS.memorySelfUntag,
      actorUserId: access.actor.id,
      actorRoleSummary: roleSummary(access.membership),
      familyId,
      targetType: "memory",
      targetId: memory.id,
      outcome: "success",
      requestId,
      changeSummary: {
        memberId: member.id,
        removedDraftTag: Boolean(draftTag),
        removedPublishedEditionTag: editionHasTag,
        draftRevisionBefore: memory.draftRevision,
        draftRevisionAfter: updatedMemory.draftRevision,
      },
    });
  }, DB_TRANSACTION_OPTIONS);
  return getMemoryDetail({ db, actor, familyId, memoryId });
}

export async function grantMemoryTagConsent(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memoryId: string;
  input: GrantMemoryTagConsentInput;
  requestId: string;
}): Promise<MemoryTagConsentView> {
  const { db, actor, familyId, memoryId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(memoryId) || !isUuid(input.memberId)) {
    throw notFoundOrNoAccessError();
  }
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `memory:${memoryId}`);
    const access = await requireActiveFamilyMembership(tx, actor, familyId);
    const member = await tx.member.findFirst({
      where: { id: input.memberId, familyId, deletedAt: null },
      select: { id: true, ownerUserId: true },
    });
    if (!member || member.ownerUserId !== access.actor.id) {
      throw notFoundOrNoAccessError();
    }
    const memory = await tx.memory.findFirst({
      where: { id: memoryId, familyId },
      include: {
        publishedEdition: {
          select: { audienceType: true, audienceGroupId: true },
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
    const visibility = resolveCurrentVisibility(memory, context);
    if (!visibility.canView) throw notFoundOrNoAccessError();
    if (visibility.archived) {
      throw stateConflictError("ความทรงจำที่เก็บเข้าคลังอ่านได้อย่างเดียว");
    }
    const guard = await tx.memoryTagGuard.findUnique({
      where: { memoryId_memberId: { memoryId: memory.id, memberId: member.id } },
    });
    if (!guard) {
      throw stateConflictError("ไม่มีการถอดแท็กที่ต้องให้ความยินยอมสำหรับรายการนี้");
    }
    if (
      !isMemoryRetagBlocked({
        selfUntaggedAt: guard.selfUntaggedAt,
        reconsentedAt: guard.reconsentedAt,
      }) &&
      guard.reconsentedAt
    ) {
      return {
        memoryId: memory.id,
        memberId: member.id,
        reconsentedAt: guard.reconsentedAt.toISOString(),
        reconsentedByUserId: guard.reconsentedByUserId ?? access.actor.id,
      };
    }
    const now = new Date();
    const updated = await tx.memoryTagGuard.update({
      where: { id: guard.id },
      data: { reconsentedAt: now, reconsentedByUserId: access.actor.id },
    });
    await writeAuditEvent(tx, {
      action: MEMORY_AUDIT_ACTIONS.memoryTagConsent,
      actorUserId: access.actor.id,
      actorRoleSummary: roleSummary(access.membership),
      familyId,
      targetType: "memory",
      targetId: memory.id,
      outcome: "success",
      requestId,
      changeSummary: {
        memberId: member.id,
        reconsentedAt: now.toISOString(),
      },
    });
    return {
      memoryId: memory.id,
      memberId: member.id,
      reconsentedAt: (updated.reconsentedAt ?? now).toISOString(),
      reconsentedByUserId: access.actor.id,
    };
  }, DB_TRANSACTION_OPTIONS);
}

async function assertMemorySelfServiceReplayAccess(params: {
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
    include: {
      publishedEdition: {
        select: { audienceType: true, audienceGroupId: true },
      },
    },
  });
  if (!memory) throw notFoundOrNoAccessError();
  const context = await getMemoryAudienceContext({
    db,
    membership: access.membership,
    memory,
    edition: memory.publishedEdition,
    actorUserId: access.actor.id,
  });
  if (!resolveCurrentVisibility(memory, context).canView) throw notFoundOrNoAccessError();
}

export async function assertMemorySelfUntagReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memoryId: string;
}): Promise<void> {
  await assertMemorySelfServiceReplayAccess(params);
}

export async function assertMemoryTagConsentReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memoryId: string;
}): Promise<void> {
  await assertMemorySelfServiceReplayAccess(params);
}
