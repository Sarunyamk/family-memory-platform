import type { PlatformRole, PrismaClient, User } from "@/generated/prisma/client";
import type { UpdatePlatformRoleInput, UpdateUserStatusInput } from "@/domain/schemas/admin-user";
import { isUuid } from "@/lib/validation/is-uuid";
import { assertSuperAdmin } from "@/server/auth/authorization";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import {
  forbiddenError,
  lastActiveSuperAdminError,
  lastFamilyMembershipError,
  notFoundOrNoAccessError,
  revisionConflictError,
} from "@/server/http/api-errors";

const SUPER_ADMIN_LOCK = "platform-super-admin-guard";

export async function updateUserStatus(params: {
  actor: User;
  targetUserId: string;
  input: UpdateUserStatusInput;
  requestId: string;
  db: PrismaClient;
}): Promise<{ userId: string; status: "active" | "inactive"; accountRevision: number }> {
  const { actor, targetUserId, input, requestId, db } = params;
  assertSuperAdmin(actor);
  if (!isUuid(targetUserId)) throw notFoundOrNoAccessError();

  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, SUPER_ADMIN_LOCK);
    const currentActor = await tx.user.findUnique({
      where: { id: actor.id },
      select: { id: true, status: true, platformRole: true },
    });
    if (
      !currentActor ||
      currentActor.status !== "active" ||
      currentActor.platformRole !== "platform_super_admin"
    ) {
      throw forbiddenError();
    }
    const target = await tx.user.findUnique({ where: { id: targetUserId } });
    if (!target) throw notFoundOrNoAccessError();

    if (input.expectedRevision !== undefined && target.accountRevision !== input.expectedRevision) {
      throw revisionConflictError();
    }
    if (target.status === input.status) {
      return {
        userId: target.id,
        status: target.status,
        accountRevision: target.accountRevision,
      };
    }

    if (
      input.status === "inactive" &&
      target.status === "active" &&
      target.platformRole === "platform_super_admin"
    ) {
      const activeSuperAdmins = await tx.user.count({
        where: { status: "active", platformRole: "platform_super_admin" },
      });
      if (activeSuperAdmins <= 1) throw lastActiveSuperAdminError();
    }

    if (input.status === "active") {
      const familyCount = await tx.membership.count({ where: { userId: target.id } });
      if (familyCount === 0) throw lastFamilyMembershipError();
    }

    const updated = await tx.user.update({
      where: { id: target.id },
      data: {
        status: input.status,
        accountRevision: { increment: 1 },
      },
      select: { id: true, status: true, accountRevision: true },
    });

    let sessionsRevoked = 0;
    if (input.status === "inactive") {
      sessionsRevoked = (await tx.session.deleteMany({ where: { userId: target.id } })).count;
    }

    await writeAuditEvent(tx, {
      action: "account_status_change",
      actorUserId: actor.id,
      actorRoleSummary: "platform_super_admin",
      targetType: "user",
      targetId: target.id,
      outcome: "success",
      requestId,
      changeSummary: {
        statusBefore: target.status,
        statusAfter: updated.status,
        accountRevisionBefore: target.accountRevision,
        accountRevisionAfter: updated.accountRevision,
        sessionsRevoked,
      },
    });

    return {
      userId: updated.id,
      status: updated.status,
      accountRevision: updated.accountRevision,
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function updatePlatformRole(params: {
  actor: User;
  targetUserId: string;
  input: UpdatePlatformRoleInput;
  requestId: string;
  db: PrismaClient;
}): Promise<{
  userId: string;
  platformRole: PlatformRole | null;
  accountRevision: number;
}> {
  const { actor, targetUserId, input, requestId, db } = params;
  assertSuperAdmin(actor);
  if (!isUuid(targetUserId)) throw notFoundOrNoAccessError();

  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, SUPER_ADMIN_LOCK);
    const currentActor = await tx.user.findUnique({
      where: { id: actor.id },
      select: { id: true, status: true, platformRole: true },
    });
    if (
      !currentActor ||
      currentActor.status !== "active" ||
      currentActor.platformRole !== "platform_super_admin"
    ) {
      throw forbiddenError();
    }
    const target = await tx.user.findUnique({ where: { id: targetUserId } });
    if (!target) throw notFoundOrNoAccessError();
    if (target.accountRevision !== input.expectedRevision) throw revisionConflictError();

    const nextRole = input.role as PlatformRole | null;
    if (target.platformRole === nextRole) {
      return {
        userId: target.id,
        platformRole: target.platformRole,
        accountRevision: target.accountRevision,
      };
    }

    if (
      target.platformRole === "platform_super_admin" &&
      target.status === "active" &&
      nextRole === null
    ) {
      const activeSuperAdmins = await tx.user.count({
        where: { status: "active", platformRole: "platform_super_admin" },
      });
      if (activeSuperAdmins <= 1) throw lastActiveSuperAdminError();
    }

    const updated = await tx.user.update({
      where: { id: target.id },
      data: {
        platformRole: nextRole,
        accountRevision: { increment: 1 },
      },
      select: { id: true, platformRole: true, accountRevision: true },
    });

    await writeAuditEvent(tx, {
      action: "platform_role_change",
      actorUserId: actor.id,
      actorRoleSummary: "platform_super_admin",
      targetType: "user",
      targetId: target.id,
      outcome: "success",
      requestId,
      changeSummary: {
        platformRoleBefore: target.platformRole,
        platformRoleAfter: updated.platformRole,
        accountRevisionBefore: target.accountRevision,
        accountRevisionAfter: updated.accountRevision,
      },
    });

    return {
      userId: updated.id,
      platformRole: updated.platformRole,
      accountRevision: updated.accountRevision,
    };
  }, DB_TRANSACTION_OPTIONS);
}
