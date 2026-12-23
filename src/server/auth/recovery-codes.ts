import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";
import { AUTH_POLICY } from "@/domain/constants/auth";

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
 * Replaces the user's recovery code batch atomically. Plaintext codes are
 * returned once to the caller and are never stored in the database/logs.
 */
export async function issueRecoveryCodes(
  db: PrismaClient,
  userId: string,
  options: { count?: number; now?: Date } = {},
): Promise<string[]> {
  const now = options.now ?? new Date();
  const codes = generateRecoveryCodes(options.count);
  const batchId = randomUUID();

  await db.$transaction([
    db.recoveryCode.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: now },
    }),
    db.recoveryCode.createMany({
      data: codes.map((code) => ({
        userId,
        batchId,
        codeHash: hashRecoveryCode(code),
        createdAt: now,
      })),
    }),
  ]);

  return codes;
}

export async function consumeRecoveryCode(
  db: PrismaClient,
  userId: string,
  code: string,
  now: Date = new Date(),
): Promise<boolean> {
  const result = await db.recoveryCode.updateMany({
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

export async function revokeRecoveryCodes(
  db: PrismaClient,
  userId: string,
  now: Date = new Date(),
): Promise<number> {
  const result = await db.recoveryCode.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: now },
  });
  return result.count;
}
