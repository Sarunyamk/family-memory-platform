import { hashPassword } from "better-auth/crypto";
import type { PrismaClient, User } from "@/generated/prisma/client";
import { validatePassphrase } from "@/domain/auth/passphrase";
import type { RedeemUserRecoveryCodeInput } from "@/domain/schemas/user-recovery-codes";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import {
  recoveryInvalidError,
  stateConflictError,
  validationFailedError,
} from "@/server/http/api-errors";
import { revokeBoardRoomConnectionsForUser } from "@/server/realtime/revoke-board-room-access";
import { consumeRecoveryCodeOn, createRecoveryCodeBatch, hashRecoveryCode } from "./recovery-codes";

export type OwnRecoveryCodesData = {
  recoveryCodes: string[];
  count: number;
  createdAt: string;
};

export type UserRecoveryRedeemData = {
  recovered: true;
  recoveryCodes: string[];
  count: number;
};

const ACCOUNT_INELIGIBLE_MESSAGE = "สร้างรหัสกู้คืนได้เฉพาะบัญชีที่ใช้งานอยู่และตั้งรหัสผ่านแล้ว";

function recoveryCodesLockKey(userId: string): string {
  return `recovery-codes:${userId}`;
}

function actorRoleSummary(actor: User): string {
  return actor.platformRole === "platform_super_admin" ? "platform_super_admin" : "member";
}

/**
 * Generates/rotates the signed-in user's 10-code batch. Existing active codes
 * are revoked in the same transaction; plaintext codes are returned once and
 * only hashes are stored.
 */
export async function issueOwnRecoveryCodes(params: {
  actor: User;
  requestId: string;
  db: PrismaClient;
  now?: Date;
}): Promise<OwnRecoveryCodesData> {
  const { actor, requestId, db } = params;
  const now = params.now ?? new Date();

  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, recoveryCodesLockKey(actor.id));
    const fresh = await tx.user.findUnique({
      where: { id: actor.id },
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
    if (!fresh || fresh.status !== "active" || fresh.accounts.length === 0) {
      throw stateConflictError(ACCOUNT_INELIGIBLE_MESSAGE);
    }

    const batch = await createRecoveryCodeBatch(tx, fresh.id, { now });
    await writeAuditEvent(tx, {
      action: "recovery_codes_issue",
      actorUserId: fresh.id,
      actorRoleSummary: actorRoleSummary(actor),
      targetType: "user",
      targetId: fresh.id,
      outcome: "success",
      requestId,
      changeSummary: {
        count: batch.codes.length,
        batchId: batch.batchId,
        revokedPreviousCount: batch.revokedCount,
      },
    });

    return {
      recoveryCodes: batch.codes,
      count: batch.codes.length,
      createdAt: batch.createdAt.toISOString(),
    };
  }, DB_TRANSACTION_OPTIONS);
}

/**
 * Public user-held recovery code redeem: consumes one code, replaces the
 * credential password hash, revokes every session, rotates the recovery code
 * batch, and audits without secrets in one transaction. Returns the new batch
 * once; no session/login is created.
 */
export async function redeemUserRecoveryCode(params: {
  input: RedeemUserRecoveryCodeInput;
  requestId: string;
  db: PrismaClient;
  now?: Date;
}): Promise<UserRecoveryRedeemData> {
  const { input, requestId, db } = params;
  const now = params.now ?? new Date();
  const target = await db.user.findUnique({
    where: { username: input.username },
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

  const codeHash = hashRecoveryCode(input.code);
  const activeCode = await db.recoveryCode.findFirst({
    where: { userId: target.id, codeHash, usedAt: null, revokedAt: null },
    select: { id: true },
  });
  if (!activeCode) throw recoveryInvalidError();

  const passphraseResult = validatePassphrase(input.newPassphrase);
  if (!passphraseResult.ok) {
    throw validationFailedError([{ field: "newPassphrase", code: passphraseResult.code }]);
  }
  const passwordHash = await hashPassword(passphraseResult.normalized);

  const result = await db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, recoveryCodesLockKey(target.id));
    const freshTarget = await tx.user.findUnique({
      where: { id: target.id },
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

    const consumed = await consumeRecoveryCodeOn(tx, freshTarget.id, input.code, now);
    if (!consumed) throw recoveryInvalidError();

    const updatedAccount = await tx.account.updateMany({
      where: { userId: freshTarget.id, providerId: "credential", password: { not: null } },
      data: { password: passwordHash },
    });
    if (updatedAccount.count < 1) throw recoveryInvalidError();

    const deletedSessions = await tx.session.deleteMany({ where: { userId: freshTarget.id } });
    const batch = await createRecoveryCodeBatch(tx, freshTarget.id, { now });

    await writeAuditEvent(tx, {
      action: "recovery_codes_redeem",
      actorUserId: freshTarget.id,
      actorRoleSummary: "recovered_user",
      targetType: "user",
      targetId: freshTarget.id,
      outcome: "success",
      requestId,
      changeSummary: {
        sessionsRevoked: deletedSessions.count,
        newBatchId: batch.batchId,
        revokedPreviousCount: batch.revokedCount,
      },
    });

    return {
      recovered: true as const,
      recoveryCodes: batch.codes,
      count: batch.codes.length,
    };
  }, DB_TRANSACTION_OPTIONS);

  await revokeBoardRoomConnectionsForUser({
    db,
    userId: target.id,
    reason: "recovery_code_redeemed",
  });

  return result;
}
