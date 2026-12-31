import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";
import { AUTH_POLICY } from "@/domain/constants/auth";

export type RecoveryCodeClient = Pick<PrismaClient, "recoveryCode">;

export type RecoveryCodeBatch = {
  batchId: string;
  codes: string[];
  revokedCount: number;
  createdAt: Date;
};

export function hashRecoveryCode(code: string): string {
  return createHash("sha256").update(code, "utf8").digest("hex");
}

export function generateRecoveryCodes(
  count: number = AUTH_POLICY.recoveryCodeCount,
  bytes: number = AUTH_POLICY.recoveryCodeBytes,
): string[] {
  return Array.from({ length: count }, () => randomBytes(bytes).toString("base64url"));
}

/**
 * Revokes every not-yet-revoked code row for a user (used rows included) and
 * returns how many rows were updated.
 */
export async function revokeActiveRecoveryCodes(
  client: RecoveryCodeClient,
  userId: string,
  now: Date = new Date(),
): Promise<number> {
  const result = await client.recoveryCode.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: now },
  });
  return result.count;
}

/**
 * Creates one 10-code batch inside the caller's client/transaction. Previous
 * active codes are revoked first; only hashes are stored and plaintext codes
 * are returned once to the caller.
 */
export async function createRecoveryCodeBatch(
  client: RecoveryCodeClient,
  userId: string,
  options: { count?: number; now?: Date } = {},
): Promise<RecoveryCodeBatch> {
  const now = options.now ?? new Date();
  const codes = generateRecoveryCodes(options.count);
  const batchId = randomUUID();
  const revokedCount = await revokeActiveRecoveryCodes(client, userId, now);
  await client.recoveryCode.createMany({
    data: codes.map((code) => ({
      userId,
      batchId,
      codeHash: hashRecoveryCode(code),
      createdAt: now,
    })),
  });
  return { batchId, codes, revokedCount, createdAt: now };
}

/**
 * Replaces the user's recovery code batch atomically. Plaintext codes are
 * returned once to the caller and are never stored in the database/logs.
 */
export async function issueRecoveryCodes(
  db: PrismaClient,
  userId: string,
  options: { count?: number; now?: Date } = {},
): Promise<string[]> {
  return db.$transaction(async (tx) => {
    const batch = await createRecoveryCodeBatch(tx, userId, options);
    return batch.codes;
  });
}

/**
 * Consumes one matching active code on the caller's client/transaction.
 * Returns true only for the single request that flips usedAt.
 */
export async function consumeRecoveryCodeOn(
  client: RecoveryCodeClient,
  userId: string,
  code: string,
  now: Date = new Date(),
): Promise<boolean> {
  const result = await client.recoveryCode.updateMany({
    where: {
      userId,
      codeHash: hashRecoveryCode(code),
      usedAt: null,
      revokedAt: null,
    },
    data: { usedAt: now },
  });
  return result.count === 1;
}

export async function consumeRecoveryCode(
  db: PrismaClient,
  userId: string,
  code: string,
  now: Date = new Date(),
): Promise<boolean> {
  return consumeRecoveryCodeOn(db, userId, code, now);
}

export async function revokeRecoveryCodes(
  db: PrismaClient,
  userId: string,
  now: Date = new Date(),
): Promise<number> {
  return revokeActiveRecoveryCodes(db, userId, now);
}
