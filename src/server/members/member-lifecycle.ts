import type { Prisma, PrismaClient, User } from "@/generated/prisma/client";
import { MEMBER_AUDIT_ACTIONS, MEMBER_RESTORE_WINDOW_DAYS } from "@/domain/constants/members";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import {
  forbiddenError,
  memberIsTreeRootError,
  notFoundOrNoAccessError,
  revisionConflictError,
  stateConflictError,
} from "@/server/http/api-errors";
import { requireFamilyMemberOrSuperAdmin } from "@/server/families/family-access";
import { requireGraphManagerAccess, type MemberRestoreRole } from "./member-access";

const RESTORE_WINDOW_MS = MEMBER_RESTORE_WINDOW_DAYS * 24 * 60 * 60 * 1000;

class MemberRestoreDeniedError extends Error {
  constructor() {
    super("member restore denied");
    this.name = "MemberRestoreDeniedError";
  }
}

export type BlindRestoreProjection = {
  resourceType: "member" | "relationship";
  resourceId: string;
  deletedAt: string;
  deletedByUserId: string | null;
  originalOwner: { userId: string } | null;
  refCount: number;
  restoredAt: string;
  treeRevision: number;
};

async function countMemberRefs(
  tx: Prisma.TransactionClient,
  familyId: string,
  memberId: string,
): Promise<number> {
  const [relationshipCount, helperCount] = await Promise.all([
    tx.relationship.count({
      where: {
        familyId,
        deletedAt: null,
        OR: [{ fromMemberId: memberId }, { toMemberId: memberId }],
      },
    }),
    tx.profileHelper.count({ where: { memberId } }),
  ]);
  return relationshipCount + helperCount;
}

export async function deleteMember(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memberId: string;
  input: { confirm: true; expectedTreeRevision: number };
  requestId: string;
}): Promise<{ memberId: string; deletedAt: string; treeRevision: number }> {
  const { db, actor, familyId, memberId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(memberId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `tree:${familyId}`);
    const access = await requireGraphManagerAccess(tx, actor, familyId);
    const member = await tx.member.findFirst({
      where: { id: memberId, familyId, deletedAt: null },
    });
    if (!member) throw notFoundOrNoAccessError();
    if (access.family.treeRevision !== input.expectedTreeRevision) {
      throw revisionConflictError();
    }

    const rootRefs = await tx.treeRoot.findMany({
      where: { familyId, rootMemberIds: { has: member.id } },
      select: { scopeKey: true, groupId: true },
    });
    if (rootRefs.length > 0) {
      const references = rootRefs.map((root) =>
        root.groupId
          ? { scope: "group" as const, groupId: root.groupId }
          : { scope: "family" as const, familyId },
      );
      throw memberIsTreeRootError(references);
    }

    const refCount = await countMemberRefs(tx, familyId, member.id);
    const now = new Date();
    const updated = await tx.member.update({
      where: { id: member.id },
      data: { deletedAt: now },
      select: { deletedAt: true },
    });
    const family = await tx.family.update({
      where: { id: familyId },
      data: { treeRevision: { increment: 1 } },
      select: { treeRevision: true },
    });

    await tx.deletionLedger.create({
      data: {
        entityType: "member",
        entityId: member.id,
        familyId,
        actorUserId: actor.id,
        kind: "soft_delete",
        occurredAt: now,
        requestId,
        metadata: {
          ownerLinked: member.ownerUserId !== null,
          refCount,
          profileRevision: member.profileRevision,
          custodyRevision: member.custodyRevision,
          treeRevisionAfter: family.treeRevision,
        },
      },
    });
    await writeAuditEvent(tx, {
      action: MEMBER_AUDIT_ACTIONS.memberDelete,
      actorUserId: actor.id,
      actorRoleSummary: access.isSuperAdmin
        ? "platform_super_admin"
        : (access.membership?.roles[0] ?? "user"),
      familyId,
      targetType: "member",
      targetId: member.id,
      outcome: "success",
      requestId,
      changeSummary: {
        deletedAt: now.toISOString(),
        ownerLinked: member.ownerUserId !== null,
        refCount,
        treeRevisionBefore: access.family.treeRevision,
        treeRevisionAfter: family.treeRevision,
      },
    });
    return {
      memberId: member.id,
      deletedAt: (updated.deletedAt ?? now).toISOString(),
      treeRevision: family.treeRevision,
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function restoreMember(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memberId: string;
  input: { expectedTreeRevision: number };
  requestId: string;
}): Promise<BlindRestoreProjection> {
  const { db, actor, familyId, memberId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(memberId)) throw notFoundOrNoAccessError();
  try {
    return await db.$transaction(async (tx) => {
      await acquireTransactionAdvisoryLock(tx, `tree:${familyId}`);
      const access = await requireFamilyMemberOrSuperAdmin(tx, actor, familyId);
      const member = await tx.member.findFirst({ where: { id: memberId, familyId } });
      if (!member) throw notFoundOrNoAccessError();

      let role: MemberRestoreRole | null = null;
      if (access.isSuperAdmin) role = "super_admin";
      else if (!access.membership) throw notFoundOrNoAccessError();
      else if (access.membership.roles.includes("family_owner")) role = "family_owner";
      else if (member.ownerUserId === actor.id) role = "owner";
      if (!role) throw new MemberRestoreDeniedError();

      if (!member.deletedAt) throw stateConflictError("สมาชิกนี้ไม่ได้อยู่ในถังขยะ");
      const now = new Date();
      if (now.getTime() - member.deletedAt.getTime() > RESTORE_WINDOW_MS) {
        throw stateConflictError("หมดระยะเวลากู้คืนภายใน 30 วันแล้ว");
      }
      if (access.family.treeRevision !== input.expectedTreeRevision) {
        throw revisionConflictError();
      }

      const refCount = await countMemberRefs(tx, familyId, member.id);
      const previousDeletion = await tx.deletionLedger.findFirst({
        where: { entityType: "member", entityId: member.id, kind: "soft_delete" },
        orderBy: [{ occurredAt: "desc" }],
        select: { actorUserId: true },
      });
      await tx.member.update({ where: { id: member.id }, data: { deletedAt: null } });
      const family = await tx.family.update({
        where: { id: familyId },
        data: { treeRevision: { increment: 1 } },
        select: { treeRevision: true },
      });
      const deletedAtIso = member.deletedAt.toISOString();
      const summary = {
        resourceType: "member",
        deletedAt: deletedAtIso,
        restoredAt: now.toISOString(),
        originalOwnerUserId: member.ownerUserId,
        refCount,
        treeRevisionBefore: access.family.treeRevision,
        treeRevisionAfter: family.treeRevision,
        restoreRole: role,
      };
      await tx.deletionLedger.create({
        data: {
          entityType: "member",
          entityId: member.id,
          familyId,
          actorUserId: actor.id,
          kind: "restore",
          occurredAt: now,
          requestId,
          metadata: {
            deletedAt: deletedAtIso,
            originalOwnerUserId: member.ownerUserId,
            refCount,
            treeRevisionAfter: family.treeRevision,
          },
        },
      });
      await writeAuditEvent(tx, {
        action: MEMBER_AUDIT_ACTIONS.blindRestore,
        actorUserId: actor.id,
        actorRoleSummary: access.isSuperAdmin ? "platform_super_admin" : "family_owner",
        familyId,
        targetType: "member",
        targetId: member.id,
        outcome: "success",
        requestId,
        changeSummary: summary,
      });
      return {
        resourceType: "member" as const,
        resourceId: member.id,
        deletedAt: deletedAtIso,
        deletedByUserId: previousDeletion?.actorUserId ?? null,
        originalOwner: member.ownerUserId ? { userId: member.ownerUserId } : null,
        refCount,
        restoredAt: now.toISOString(),
        treeRevision: family.treeRevision,
      };
    }, DB_TRANSACTION_OPTIONS);
  } catch (error) {
    if (error instanceof MemberRestoreDeniedError) {
      await writeAuditEvent(db, {
        action: MEMBER_AUDIT_ACTIONS.blindRestoreDenied,
        actorUserId: actor.id,
        actorRoleSummary: actor.platformRole ?? "family_member",
        familyId,
        targetType: "member",
        targetId: memberId,
        outcome: "denied",
        reason: "not_authorized",
        requestId,
        changeSummary: { resourceType: "member", attemptedAction: "restore" },
      }).catch(() => undefined);
      throw forbiddenError();
    }
    throw error;
  }
}

export async function assertMemberLifecycleReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memberId: string;
  mode: "delete" | "restore";
}): Promise<void> {
  const { db, actor, familyId, memberId, mode } = params;
  if (!isUuid(memberId)) throw notFoundOrNoAccessError();
  if (mode === "delete") {
    await requireGraphManagerAccess(db, actor, familyId);
    const member = await db.member.findFirst({
      where: { id: memberId, familyId },
      select: { id: true },
    });
    if (!member) throw notFoundOrNoAccessError();
    return;
  }
  const access = await requireFamilyMemberOrSuperAdmin(db, actor, familyId);
  const member = await db.member.findFirst({
    where: { id: memberId, familyId },
    select: { ownerUserId: true },
  });
  if (!member) throw notFoundOrNoAccessError();
  if (access.isSuperAdmin) return;
  if (!access.membership) throw notFoundOrNoAccessError();
  if (access.membership.roles.includes("family_owner")) return;
  if (member.ownerUserId === actor.id) return;
  throw forbiddenError();
}
