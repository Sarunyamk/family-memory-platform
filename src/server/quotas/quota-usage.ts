import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import type { QuotaFeature } from "@/domain/constants/quotas";

export type QuotaUsageCounts = Record<QuotaFeature, number>;

export type QuotaUsageResolver = (params: {
  db: PrismaClient | Prisma.TransactionClient;
  familyId: string;
  userId: string;
}) => Promise<QuotaUsageCounts>;

let testResolver: QuotaUsageResolver | null = null;

/**
 * Count usage is derived from domain rows (including drafts/archives/sealed
 * items) under the caller's quota lock. Boards count includes archived boards;
 * Capsules models land in a later task.
 */
export async function resolveQuotaUsage(params: {
  db: PrismaClient | Prisma.TransactionClient;
  familyId: string;
  userId: string;
}): Promise<QuotaUsageCounts> {
  if (testResolver) return testResolver(params);
  const [boards, memories] = await Promise.all([
    params.db.board.count({
      where: { familyId: params.familyId, creatorUserId: params.userId },
    }),
    params.db.memory.count({
      where: { familyId: params.familyId, creatorUserId: params.userId },
    }),
  ]);
  return { boards, memories, capsules: 0 };
}

export function setQuotaUsageResolverForTests(resolver: QuotaUsageResolver | null): void {
  testResolver = resolver;
}
