import type { PrismaClient, User } from "@/generated/prisma/client";
import { MEMORY_AUDIT_ACTIONS } from "@/domain/constants/memories";
import { isMemoryRetagBlocked } from "@/domain/memories/tag-guard";
import type {
  GrantMemoryTagConsentInput,
  MemoryTagConsentView,
  MemoryView,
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
import { resolveMemoryAccess } from "./memory-access";
import { memoryWithScenesInclude, projectMemoryWithScenes } from "./memories";

function roleSummary(membership: { roles: readonly string[] }): string {
  return membership.roles[0] ?? "family_member";
}

export async function selfUntagMemory(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memoryId: string;
  input: SelfUntagMemoryInput;
  requestId: string;
}): Promise<MemoryView> {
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
    if (!permission.canView) throw notFoundOrNoAccessError();
    if (
      input.expectedDraftRevision !== undefined &&
      memory.draftRevision !== input.expectedDraftRevision
    ) {
      throw revisionConflictError();
    }
    const tag = await tx.memoryTag.findUnique({
      where: { memoryId_memberId: { memoryId: memory.id, memberId: member.id } },
    });
    if (!tag) {
      const current = await tx.memory.findUniqueOrThrow({
        where: { id: memory.id },
        include: memoryWithScenesInclude,
      });
      return projectMemoryWithScenes(current);
    }
    await tx.memoryTag.delete({ where: { id: tag.id } });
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
        draftRevisionBefore: memory.draftRevision,
        draftRevisionAfter: updatedMemory.draftRevision,
      },
    });
    const refreshed = await tx.memory.findUniqueOrThrow({
      where: { id: memory.id },
      include: memoryWithScenesInclude,
    });
    return projectMemoryWithScenes(refreshed);
  }, DB_TRANSACTION_OPTIONS);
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
    if (!permission.canView) throw notFoundOrNoAccessError();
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
  const memory = await db.memory.findFirst({ where: { id: memoryId, familyId } });
  if (!memory) throw notFoundOrNoAccessError();
  const permission = await resolveMemoryAccess({
    db,
    membership: access.membership,
    memory,
    actorUserId: access.actor.id,
  });
  if (!permission.canView) throw notFoundOrNoAccessError();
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
