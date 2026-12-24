import type { Prisma, PrismaClient, ProfileHelperStatus, User } from "@/generated/prisma/client";
import {
  MEMBER_AUDIT_ACTIONS,
  type ProfileHelperStatus as ProfileHelperStatusName,
} from "@/domain/constants/members";
import type {
  AddProfileHelperInput,
  ConfirmProfileHelpersInput,
  SetCustodianInput,
} from "@/domain/schemas/member";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import {
  forbiddenError,
  notFoundOrNoAccessError,
  revisionConflictError,
  stateConflictError,
  validationFailedError,
} from "@/server/http/api-errors";
import { requireFamilyMemberOrSuperAdmin, type DbClient } from "@/server/families/family-access";
import { requireFreshSuperAdminInTransaction, requireProfileHelperManager } from "./member-access";

export type ProfileHelperView = {
  userId: string;
  username: string | null;
  status: ProfileHelperStatusName;
  confirmedAt: string | null;
  userStatus: "active" | "inactive";
};

export type ProfileHelperListResult = {
  memberId: string;
  ownerLinked: boolean;
  custodyRevision: number;
  helpers: ProfileHelperView[];
};

async function loadActiveMember(db: DbClient, familyId: string, memberId: string) {
  if (!isUuid(memberId)) throw notFoundOrNoAccessError();
  const member = await db.member.findFirst({
    where: { id: memberId, familyId, deletedAt: null },
  });
  if (!member) throw notFoundOrNoAccessError();
  return member;
}

async function assertHelperTargetUser(params: {
  tx: Prisma.TransactionClient;
  familyId: string;
  member: { ownerUserId: string | null; custodianUserId: string | null };
  userId: string;
}): Promise<void> {
  const { tx, familyId, member, userId } = params;
  if (userId === member.ownerUserId) {
    throw validationFailedError([{ field: "userId", code: "ALREADY_OWNER" }]);
  }
  if (!member.ownerUserId && userId === member.custodianUserId) {
    throw validationFailedError([{ field: "userId", code: "ALREADY_CUSTODIAN" }]);
  }
  const target = await tx.membership.findUnique({
    where: { familyId_userId: { familyId, userId } },
    include: { user: { select: { status: true } } },
  });
  if (!target) {
    throw validationFailedError([{ field: "userId", code: "NOT_FAMILY_MEMBER" }]);
  }
  if (target.user.status !== "active") {
    throw validationFailedError([{ field: "userId", code: "INACTIVE_USER" }]);
  }
}

function helperView(row: {
  userId: string;
  status: ProfileHelperStatus;
  confirmedAt: Date | null;
  user: { username: string | null; status: "active" | "inactive" };
}): ProfileHelperView {
  return {
    userId: row.userId,
    username: row.user.username,
    status: row.status as ProfileHelperStatusName,
    confirmedAt: row.confirmedAt ? row.confirmedAt.toISOString() : null,
    userStatus: row.user.status,
  };
}

const helperInclude = {
  user: { select: { username: true, status: true } },
} satisfies Prisma.ProfileHelperInclude;

export async function listProfileHelpers(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memberId: string;
}): Promise<ProfileHelperListResult> {
  const { db, actor, familyId, memberId } = params;
  const access = await requireFamilyMemberOrSuperAdmin(db, actor, familyId);
  const member = await loadActiveMember(db, familyId, memberId);

  let allowed = access.isSuperAdmin;
  if (!allowed && access.membership) {
    if (member.ownerUserId === actor.id) allowed = true;
    else if (!member.ownerUserId && member.custodianUserId === actor.id) allowed = true;
  }
  if (!allowed) {
    const helper = await db.profileHelper.findUnique({
      where: { memberId_userId: { memberId: member.id, userId: actor.id } },
      select: { id: true },
    });
    allowed = Boolean(helper);
  }
  if (!allowed) throw forbiddenError();

  const helpers = await db.profileHelper.findMany({
    where: { memberId: member.id },
    include: helperInclude,
    orderBy: [{ createdAt: "asc" }, { userId: "asc" }],
  });
  return {
    memberId: member.id,
    ownerLinked: member.ownerUserId !== null,
    custodyRevision: member.custodyRevision,
    helpers: helpers.map(helperView),
  };
}

export async function addProfileHelper(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memberId: string;
  input: AddProfileHelperInput;
  requestId: string;
}): Promise<{
  memberId: string;
  userId: string;
  status: ProfileHelperStatusName;
  confirmedAt: string | null;
  custodyRevision: number;
}> {
  const { db, actor, familyId, memberId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(memberId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `member-custody:${memberId}`);
    const member = await loadActiveMember(tx, familyId, memberId);
    const manager = await requireProfileHelperManager({ db: tx, actor, familyId, member });
    if (member.custodyRevision !== input.expectedCustodyRevision) {
      throw revisionConflictError();
    }
    await assertHelperTargetUser({ tx, familyId, member, userId: input.userId });

    const existing = await tx.profileHelper.findUnique({
      where: { memberId_userId: { memberId: member.id, userId: input.userId } },
      include: helperInclude,
    });
    const now = new Date();
    if (existing && existing.status === "active") {
      return {
        memberId: member.id,
        userId: existing.userId,
        status: "active",
        confirmedAt: existing.confirmedAt ? existing.confirmedAt.toISOString() : null,
        custodyRevision: member.custodyRevision,
      };
    }

    const confirmedAt = member.ownerUserId ? now : null;
    const saved = existing
      ? await tx.profileHelper.update({
          where: { id: existing.id },
          data: { status: "active", confirmedAt },
          include: helperInclude,
        })
      : await tx.profileHelper.create({
          data: { memberId: member.id, userId: input.userId, status: "active", confirmedAt },
          include: helperInclude,
        });
    const updatedMember = await tx.member.update({
      where: { id: member.id },
      data: { custodyRevision: { increment: 1 } },
      select: { custodyRevision: true },
    });
    await writeAuditEvent(tx, {
      action: MEMBER_AUDIT_ACTIONS.profileAccessChange,
      actorUserId: actor.id,
      actorRoleSummary: `profile_${manager.role}`,
      familyId,
      targetType: "member",
      targetId: member.id,
      outcome: "success",
      requestId,
      changeSummary: {
        action: existing ? "helper_reactivate" : "helper_add",
        targetUserId: input.userId,
        ownerLinked: member.ownerUserId !== null,
        custodyRevisionBefore: member.custodyRevision,
        custodyRevisionAfter: updatedMember.custodyRevision,
      },
    });
    return {
      memberId: member.id,
      userId: saved.userId,
      status: "active",
      confirmedAt: confirmedAt ? confirmedAt.toISOString() : null,
      custodyRevision: updatedMember.custodyRevision,
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function removeProfileHelper(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memberId: string;
  targetUserId: string;
  expectedCustodyRevision?: number;
  requestId: string;
}): Promise<{ memberId: string; userId: string; custodyRevision: number }> {
  const { db, actor, familyId, memberId, targetUserId, expectedCustodyRevision, requestId } =
    params;
  if (!isUuid(familyId) || !isUuid(memberId) || !isUuid(targetUserId)) {
    throw notFoundOrNoAccessError();
  }
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `member-custody:${memberId}`);
    const member = await loadActiveMember(tx, familyId, memberId);
    const manager = await requireProfileHelperManager({ db: tx, actor, familyId, member });
    if (
      expectedCustodyRevision !== undefined &&
      member.custodyRevision !== expectedCustodyRevision
    ) {
      throw revisionConflictError();
    }
    const existing = await tx.profileHelper.findUnique({
      where: { memberId_userId: { memberId: member.id, userId: targetUserId } },
    });
    if (!existing) throw notFoundOrNoAccessError();
    await tx.profileHelper.delete({ where: { id: existing.id } });
    const updatedMember = await tx.member.update({
      where: { id: member.id },
      data: { custodyRevision: { increment: 1 } },
      select: { custodyRevision: true },
    });
    await writeAuditEvent(tx, {
      action: MEMBER_AUDIT_ACTIONS.profileAccessChange,
      actorUserId: actor.id,
      actorRoleSummary: `profile_${manager.role}`,
      familyId,
      targetType: "member",
      targetId: member.id,
      outcome: "success",
      requestId,
      changeSummary: {
        action: "helper_remove",
        targetUserId,
        previousStatus: existing.status,
        custodyRevisionBefore: member.custodyRevision,
        custodyRevisionAfter: updatedMember.custodyRevision,
      },
    });
    return {
      memberId: member.id,
      userId: targetUserId,
      custodyRevision: updatedMember.custodyRevision,
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function confirmProfileHelpers(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memberId: string;
  input: ConfirmProfileHelpersInput;
  requestId: string;
}): Promise<{
  memberId: string;
  activeHelperUserIds: string[];
  custodyRevision: number;
  helpers: ProfileHelperView[];
}> {
  const { db, actor, familyId, memberId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(memberId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `member-custody:${memberId}`);
    const member = await loadActiveMember(tx, familyId, memberId);
    const manager = await requireProfileHelperManager({ db: tx, actor, familyId, member });
    if (!member.ownerUserId) {
      throw stateConflictError("ยังไม่ได้ผูกบัญชีเจ้าของโปรไฟล์");
    }
    if (manager.role !== "owner" && manager.role !== "super_admin") throw forbiddenError();
    if (member.custodyRevision !== input.expectedCustodyRevision) {
      throw revisionConflictError();
    }
    const helpers = await tx.profileHelper.findMany({
      where: { memberId: member.id },
      include: helperInclude,
    });
    const existingIds = new Set(helpers.map((helper) => helper.userId));
    const unknown = input.activeHelperUserIds.filter((id) => !existingIds.has(id));
    if (unknown.length > 0) {
      throw validationFailedError([{ field: "activeHelperUserIds", code: "UNKNOWN_HELPER" }]);
    }
    const activeSet = new Set(input.activeHelperUserIds);
    const now = new Date();
    let changed = false;
    for (const helper of helpers) {
      const shouldBeActive = activeSet.has(helper.userId);
      const nextStatus: ProfileHelperStatus = shouldBeActive ? "active" : "suspended";
      const nextConfirmedAt = shouldBeActive
        ? helper.status === "active" && helper.confirmedAt
          ? helper.confirmedAt
          : now
        : null;
      if (
        helper.status !== nextStatus ||
        (helper.confirmedAt?.getTime() ?? null) !== (nextConfirmedAt?.getTime() ?? null)
      ) {
        changed = true;
        await tx.profileHelper.update({
          where: { id: helper.id },
          data: { status: nextStatus, confirmedAt: nextConfirmedAt },
        });
      }
    }
    let custodyRevision = member.custodyRevision;
    if (changed) {
      const updatedMember = await tx.member.update({
        where: { id: member.id },
        data: { custodyRevision: { increment: 1 } },
        select: { custodyRevision: true },
      });
      custodyRevision = updatedMember.custodyRevision;
      await writeAuditEvent(tx, {
        action: MEMBER_AUDIT_ACTIONS.profileAccessChange,
        actorUserId: actor.id,
        actorRoleSummary: `profile_${manager.role}`,
        familyId,
        targetType: "member",
        targetId: member.id,
        outcome: "success",
        requestId,
        changeSummary: {
          action: "helpers_confirm",
          activeHelperUserIds: input.activeHelperUserIds,
          suspendedHelperUserIds: helpers
            .filter((helper) => !activeSet.has(helper.userId))
            .map((helper) => helper.userId),
          custodyRevisionBefore: member.custodyRevision,
          custodyRevisionAfter: custodyRevision,
        },
      });
    }
    const refreshed = await tx.profileHelper.findMany({
      where: { memberId: member.id },
      include: helperInclude,
      orderBy: [{ createdAt: "asc" }, { userId: "asc" }],
    });
    return {
      memberId: member.id,
      activeHelperUserIds: refreshed
        .filter((helper) => helper.status === "active")
        .map((helper) => helper.userId),
      custodyRevision,
      helpers: refreshed.map(helperView),
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function setMemberCustodian(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memberId: string;
  input: SetCustodianInput;
  requestId: string;
}): Promise<{ memberId: string; custodianUserId: string; custodyRevision: number }> {
  const { db, actor, familyId, memberId, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(memberId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `member-custody:${memberId}`);
    await requireFreshSuperAdminInTransaction(tx, actor);
    const member = await loadActiveMember(tx, familyId, memberId);
    if (member.ownerUserId) {
      throw stateConflictError("โปรไฟล์นี้มีเจ้าของบัญชีผูกอยู่แล้ว");
    }
    if (member.custodyRevision !== input.expectedCustodyRevision) {
      throw revisionConflictError();
    }
    if (member.custodianUserId === input.userId) {
      return {
        memberId: member.id,
        custodianUserId: input.userId,
        custodyRevision: member.custodyRevision,
      };
    }
    await assertHelperTargetUser({ tx, familyId, member, userId: input.userId });
    const updated = await tx.member.update({
      where: { id: member.id },
      data: {
        custodianUserId: input.userId,
        custodyRevision: { increment: 1 },
      },
      select: { custodyRevision: true },
    });
    await writeAuditEvent(tx, {
      action: MEMBER_AUDIT_ACTIONS.profileAccessChange,
      actorUserId: actor.id,
      actorRoleSummary: "platform_super_admin",
      familyId,
      targetType: "member",
      targetId: member.id,
      outcome: "success",
      requestId,
      changeSummary: {
        action: "custodian_change",
        previousCustodianUserId: member.custodianUserId,
        newCustodianUserId: input.userId,
        custodyRevisionBefore: member.custodyRevision,
        custodyRevisionAfter: updated.custodyRevision,
      },
    });
    return {
      memberId: member.id,
      custodianUserId: input.userId,
      custodyRevision: updated.custodyRevision,
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function assertProfileHelperManagerReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memberId: string;
}): Promise<void> {
  const { db, actor, familyId, memberId } = params;
  if (!isUuid(memberId)) throw notFoundOrNoAccessError();
  const member = await loadActiveMember(db, familyId, memberId);
  await requireProfileHelperManager({ db, actor, familyId, member });
}

export async function assertCustodianReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  memberId: string;
}): Promise<void> {
  const { db, actor, familyId, memberId } = params;
  if (!isUuid(memberId)) throw notFoundOrNoAccessError();
  const fresh = await db.user.findUnique({ where: { id: actor.id } });
  if (!fresh || fresh.status !== "active" || fresh.platformRole !== "platform_super_admin") {
    throw forbiddenError();
  }
  await loadActiveMember(db, familyId, memberId);
}
