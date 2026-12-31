import { hashPassword } from "better-auth/crypto";
import type { Prisma, PrismaClient, User } from "@/generated/prisma/client";
import { validatePassphrase } from "@/domain/auth/passphrase";
import { AUTH_POLICY } from "@/domain/constants/auth";
import type { RecoveryRedeemInput } from "@/domain/schemas/recovery";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { getServerEnv } from "@/server/env";
import {
  notFoundOrNoAccessError,
  recoveryInvalidError,
  stateConflictError,
  validationFailedError,
} from "@/server/http/api-errors";
import { revokeBoardRoomConnectionsForUser } from "@/server/realtime/revoke-board-room-access";
import { assertSuperAdmin } from "./authorization";
import { revokeActiveRecoveryCodes } from "./recovery-codes";
import {
  createRecoverySecrets,
  hashRecoveryToken,
  verifyRecoveryActivationCode,
} from "./recovery-secrets";

export type IssuedRecoveryLink = {
  recoveryId: string;
  userId: string;
  username: string;
  linkToken: string;
  activationCode: string;
  expiresAt: string;
};

export type RecoveredAccount = {
  recovered: true;
};

const TARGET_INELIGIBLE_MESSAGE = "ออกรหัสกู้คืนได้เฉพาะบัญชีที่ใช้งานอยู่และตั้งรหัสผ่านแล้ว";

function actorRoleSummary(actor: User): string {
  return actor.platformRole === "platform_super_admin" ? "platform_super_admin" : "member";
}

function recoveryLockKey(userId: string): string {
  return `recovery-issue:${userId}`;
}

async function loadEligibleRecoveryTarget(
  tx: Prisma.TransactionClient,
  targetUserId: string,
): Promise<{ id: string; username: string }> {
  const target = await tx.user.findUnique({
    where: { id: targetUserId },
    select: {
      id: true,
      username: true,
      status: true,
      accounts: {
        where: { providerId: "credential", password: { not: null } },
        select: { id: true },
        take: 1,
      },
    },
  });
  if (!target) throw notFoundOrNoAccessError();
  if (target.status !== "active" || target.accounts.length === 0 || !target.username) {
    throw stateConflictError(TARGET_INELIGIBLE_MESSAGE);
  }
  return { id: target.id, username: target.username };
}

async function revokeActiveRecoveryTokensForUser(
  tx: Prisma.TransactionClient,
  params: {
    actor: User;
    targetUserId: string;
    now: Date;
    requestId: string;
    reason: "replaced";
    replacedByRecoveryId: string;
    excludeTokenIds?: readonly string[];
  },
): Promise<string[]> {
  const activeTokens = await tx.recoveryToken.findMany({
    where: {
      userId: params.targetUserId,
      consumedAt: null,
      revokedAt: null,
      expiresAt: { gt: params.now },
      ...(params.excludeTokenIds && params.excludeTokenIds.length > 0
        ? { id: { notIn: [...params.excludeTokenIds] } }
        : {}),
    },
    select: { id: true },
  });
  const ids = activeTokens.map((token) => token.id);
  if (ids.length === 0) return [];
  await tx.recoveryToken.updateMany({
    where: { id: { in: ids } },
    data: { revokedAt: params.now },
  });
  const roleSummary = actorRoleSummary(params.actor);
  for (const id of ids) {
    await writeAuditEvent(tx, {
      action: "recovery_revoke",
      actorUserId: params.actor.id,
      actorRoleSummary: roleSummary,
      targetType: "recovery_token",
      targetId: id,
      outcome: "success",
      reason: params.reason,
      requestId: params.requestId,
      changeSummary: {
        status: "revoked",
        targetUserId: params.targetUserId,
        replacedByRecoveryId: params.replacedByRecoveryId,
      },
    });
  }
  return ids;
}

/**
 * Super Admin issues a single-use recovery link + 6-digit code for an active
 * user with a credential password. Previous active links for the same user
 * are revoked in the same transaction; secrets are returned once only.
 */
export async function issueAdminRecoveryLink(params: {
  actor: User;
  targetUserId: string;
  requestId: string;
  db: PrismaClient;
  now?: Date;
}): Promise<IssuedRecoveryLink> {
  const { actor, targetUserId, requestId, db } = params;
  assertSuperAdmin(actor);
  if (!isUuid(targetUserId)) throw notFoundOrNoAccessError();
  const now = params.now ?? new Date();
  const secret = getServerEnv().BETTER_AUTH_SECRET;

  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, recoveryLockKey(targetUserId));
    const target = await loadEligibleRecoveryTarget(tx, targetUserId);
    const secrets = createRecoverySecrets(secret);
    const revokedPreviousIds = await revokeActiveRecoveryTokensForUser(tx, {
      actor,
      targetUserId,
      now,
      requestId,
      reason: "replaced",
      replacedByRecoveryId: secrets.recoveryId,
    });
    const expiresAt = new Date(now.getTime() + AUTH_POLICY.inviteTtlMs);

    await tx.recoveryToken.create({
      data: {
        id: secrets.recoveryId,
        userId: target.id,
        tokenHash: secrets.tokenHash,
        codeHash: secrets.codeHash,
        attempts: 0,
        expiresAt,
        createdByUserId: actor.id,
      },
    });

    await writeAuditEvent(tx, {
      action: "recovery_issue",
      actorUserId: actor.id,
      actorRoleSummary: actorRoleSummary(actor),
      targetType: "recovery_token",
      targetId: secrets.recoveryId,
      outcome: "success",
      requestId,
      changeSummary: {
        targetUserId: target.id,
        username: target.username,
        expiresAt: expiresAt.toISOString(),
        replacedRecoveryIds: revokedPreviousIds,
      },
    });

    return {
      recoveryId: secrets.recoveryId,
      userId: target.id,
      username: target.username,
      linkToken: secrets.linkToken,
      activationCode: secrets.activationCode,
      expiresAt: expiresAt.toISOString(),
    };
  }, DB_TRANSACTION_OPTIONS);
}

/**
 * Revokes one pending recovery link. Already-revoked links are idempotent 204;
 * used or expired links report a state conflict without touching the row.
 */
export async function revokeAdminRecoveryLink(params: {
  actor: User;
  recoveryId: string;
  requestId: string;
  db: PrismaClient;
  now?: Date;
}): Promise<void> {
  const { actor, recoveryId, requestId, db } = params;
  assertSuperAdmin(actor);
  if (!isUuid(recoveryId)) throw notFoundOrNoAccessError();
  const now = params.now ?? new Date();

  await db.$transaction(async (tx) => {
    const token = await tx.recoveryToken.findUnique({
      where: { id: recoveryId },
      select: { id: true, userId: true, consumedAt: true, revokedAt: true, expiresAt: true },
    });
    if (!token) throw notFoundOrNoAccessError();
    if (token.revokedAt) return;
    if (token.consumedAt) throw stateConflictError("ลิงก์กู้คืนนี้ถูกใช้แล้ว");
    if (now.getTime() >= token.expiresAt.getTime()) {
      throw stateConflictError("ลิงก์กู้คืนนี้หมดอายุแล้ว");
    }

    const updated = await tx.recoveryToken.updateMany({
      where: { id: token.id, consumedAt: null, revokedAt: null, expiresAt: { gt: now } },
      data: { revokedAt: now },
    });
    if (updated.count !== 1) {
      throw stateConflictError("สถานะลิงก์กู้คืนเปลี่ยนไปแล้ว กรุณาลองใหม่อีกครั้ง");
    }

    await writeAuditEvent(tx, {
      action: "recovery_revoke",
      actorUserId: actor.id,
      actorRoleSummary: actorRoleSummary(actor),
      targetType: "recovery_token",
      targetId: token.id,
      outcome: "success",
      reason: "revoked_by_admin",
      requestId,
      changeSummary: { status: "revoked", targetUserId: token.userId },
    });
  }, DB_TRANSACTION_OPTIONS);
}

/**
 * Reissues a pending/expired/revoked recovery link with fresh secrets. The old
 * link is revoked (if still active) and a used link cannot be reissued.
 */
export async function reissueAdminRecoveryLink(params: {
  actor: User;
  recoveryId: string;
  requestId: string;
  db: PrismaClient;
  now?: Date;
}): Promise<IssuedRecoveryLink> {
  const { actor, recoveryId, requestId, db } = params;
  assertSuperAdmin(actor);
  if (!isUuid(recoveryId)) throw notFoundOrNoAccessError();
  const now = params.now ?? new Date();
  const secret = getServerEnv().BETTER_AUTH_SECRET;

  return db.$transaction(async (tx) => {
    const old = await tx.recoveryToken.findUnique({
      where: { id: recoveryId },
      select: { id: true, userId: true, consumedAt: true, revokedAt: true, expiresAt: true },
    });
    if (!old) throw notFoundOrNoAccessError();
    if (old.consumedAt) {
      throw stateConflictError("ลิงก์กู้คืนนี้ถูกใช้แล้ว ไม่สามารถออกใหม่ได้");
    }

    await acquireTransactionAdvisoryLock(tx, recoveryLockKey(old.userId));
    const target = await loadEligibleRecoveryTarget(tx, old.userId);
    const secrets = createRecoverySecrets(secret);
    const revokedIds: string[] = [];

    if (!old.revokedAt) {
      const revokedOld = await tx.recoveryToken.updateMany({
        where: { id: old.id, consumedAt: null, revokedAt: null },
        data: { revokedAt: now },
      });
      if (revokedOld.count !== 1) {
        throw stateConflictError("สถานะลิงก์กู้คืนเปลี่ยนไปแล้ว กรุณาลองใหม่อีกครั้ง");
      }
      revokedIds.push(old.id);
      await writeAuditEvent(tx, {
        action: "recovery_revoke",
        actorUserId: actor.id,
        actorRoleSummary: actorRoleSummary(actor),
        targetType: "recovery_token",
        targetId: old.id,
        outcome: "success",
        reason: "reissued",
        requestId,
        changeSummary: {
          status: "revoked",
          reissued: true,
          targetUserId: old.userId,
          replacedByRecoveryId: secrets.recoveryId,
        },
      });
    }

    const revokedOthers = await revokeActiveRecoveryTokensForUser(tx, {
      actor,
      targetUserId: old.userId,
      now,
      requestId,
      reason: "replaced",
      replacedByRecoveryId: secrets.recoveryId,
      excludeTokenIds: [old.id],
    });
    revokedIds.push(...revokedOthers);
    const expiresAt = new Date(now.getTime() + AUTH_POLICY.inviteTtlMs);

    await tx.recoveryToken.create({
      data: {
        id: secrets.recoveryId,
        userId: target.id,
        tokenHash: secrets.tokenHash,
        codeHash: secrets.codeHash,
        attempts: 0,
        expiresAt,
        createdByUserId: actor.id,
      },
    });

    await writeAuditEvent(tx, {
      action: "recovery_issue",
      actorUserId: actor.id,
      actorRoleSummary: actorRoleSummary(actor),
      targetType: "recovery_token",
      targetId: secrets.recoveryId,
      outcome: "success",
      requestId,
      changeSummary: {
        targetUserId: target.id,
        username: target.username,
        expiresAt: expiresAt.toISOString(),
        replacedRecoveryIds: revokedIds,
        reissuedFromRecoveryId: old.id,
      },
    });

    return {
      recoveryId: secrets.recoveryId,
      userId: target.id,
      username: target.username,
      linkToken: secrets.linkToken,
      activationCode: secrets.activationCode,
      expiresAt: expiresAt.toISOString(),
    };
  }, DB_TRANSACTION_OPTIONS);
}

async function recordFailedRecoveryAttempt(
  db: PrismaClient,
  token: { id: string; userId: string },
  now: Date,
  requestId: string,
): Promise<void> {
  await db.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<Array<{ attempts: number; revoked: boolean }>>`
      UPDATE "auth_recovery_token"
      SET "attempts" = "attempts" + 1,
          "updatedAt" = CAST(${now} AS timestamptz),
          "revokedAt" = CASE
            WHEN "attempts" + 1 >= ${AUTH_POLICY.inviteMaxAttempts}
              THEN CAST(${now} AS timestamptz)
            ELSE "revokedAt"
          END
      WHERE "id" = CAST(${token.id} AS uuid)
        AND "consumedAt" IS NULL
        AND "revokedAt" IS NULL
        AND "expiresAt" > CAST(${now} AS timestamptz)
      RETURNING "attempts", ("revokedAt" IS NOT NULL) AS "revoked"
    `;
    const updated = rows[0];
    if (updated?.revoked) {
      await writeAuditEvent(tx, {
        action: "recovery_revoke",
        actorUserId: null,
        actorRoleSummary: "system",
        targetType: "recovery_token",
        targetId: token.id,
        outcome: "success",
        reason: "max_attempts_exceeded",
        requestId,
        changeSummary: {
          attempts: Number(updated.attempts),
          reason: "max_attempts_exceeded",
          targetUserId: token.userId,
        },
      });
    }
  }, DB_TRANSACTION_OPTIONS);
}

/**
 * Public recovery redeem: consumes the token once, replaces the credential
 * password hash, revokes every session, and appends a redacted audit event in
 * one transaction. No session or account details are returned; the user signs
 * in again with the new passphrase.
 */
export async function redeemRecovery(params: {
  input: RecoveryRedeemInput;
  requestId: string;
  db: PrismaClient;
  now?: Date;
}): Promise<RecoveredAccount> {
  const { input, requestId, db } = params;
  const now = params.now ?? new Date();
  const token = await db.recoveryToken.findUnique({
    where: { tokenHash: hashRecoveryToken(input.token) },
  });
  if (!token) throw recoveryInvalidError();
  if (
    token.consumedAt ||
    token.revokedAt ||
    now.getTime() >= token.expiresAt.getTime() ||
    token.attempts >= AUTH_POLICY.inviteMaxAttempts
  ) {
    throw recoveryInvalidError();
  }

  const codeValid = verifyRecoveryActivationCode(
    getServerEnv().BETTER_AUTH_SECRET,
    token.id,
    input.code,
    token.codeHash,
  );
  if (!codeValid) {
    await recordFailedRecoveryAttempt(db, token, now, requestId);
    throw recoveryInvalidError();
  }

  const target = await db.user.findUnique({
    where: { id: token.userId },
    select: {
      id: true,
      status: true,
      accounts: {
        where: { providerId: "credential", password: { not: null } },
        select: { id: true },
        take: 1,
      },
    },
  });
  if (!target || target.status !== "active" || target.accounts.length === 0) {
    throw recoveryInvalidError();
  }

  const passphraseResult = validatePassphrase(input.newPassphrase);
  if (!passphraseResult.ok) {
    throw validationFailedError([{ field: "newPassphrase", code: passphraseResult.code }]);
  }
  const passwordHash = await hashPassword(passphraseResult.normalized);

  await db.$transaction(async (tx) => {
    const consumed = await tx.recoveryToken.updateMany({
      where: {
        id: token.id,
        consumedAt: null,
        revokedAt: null,
        expiresAt: { gt: now },
        attempts: { lt: AUTH_POLICY.inviteMaxAttempts },
      },
      data: { consumedAt: now },
    });
    if (consumed.count !== 1) throw recoveryInvalidError();

    const freshTarget = await tx.user.findUnique({
      where: { id: token.userId },
      select: {
        id: true,
        status: true,
        accounts: {
          where: { providerId: "credential", password: { not: null } },
          select: { id: true },
        },
      },
    });
    if (!freshTarget || freshTarget.status !== "active" || freshTarget.accounts.length === 0) {
      throw recoveryInvalidError();
    }

    const updatedAccount = await tx.account.updateMany({
      where: { userId: freshTarget.id, providerId: "credential", password: { not: null } },
      data: { password: passwordHash },
    });
    if (updatedAccount.count < 1) throw recoveryInvalidError();

    const deletedSessions = await tx.session.deleteMany({ where: { userId: freshTarget.id } });
    const revokedUserCodes = await revokeActiveRecoveryCodes(tx, freshTarget.id, now);

    await writeAuditEvent(tx, {
      action: "recovery_redeem",
      actorUserId: freshTarget.id,
      actorRoleSummary: "recovered_user",
      targetType: "user",
      targetId: freshTarget.id,
      outcome: "success",
      requestId,
      changeSummary: {
        recoveryId: token.id,
        sessionsRevoked: deletedSessions.count,
        revokedUserCodeCount: revokedUserCodes,
      },
    });
  }, DB_TRANSACTION_OPTIONS);

  await revokeBoardRoomConnectionsForUser({
    db,
    userId: token.userId,
    reason: "recovery_redeemed",
  });

  return { recovered: true };
}
