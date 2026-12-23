import type { Prisma } from "@/generated/prisma/client";

/**
 * Serializes mutations sharing a logical key inside the current transaction.
 * Required for cross-row guards (last owner, last Super Admin, Family
 * authorization revision) that unique constraints cannot express.
 */
export async function acquireTransactionAdvisoryLock(
  tx: Prisma.TransactionClient,
  key: string,
): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${key}, 0))`;
}
