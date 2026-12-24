import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import type { QuotaFeature } from "@/domain/constants/quotas";

export type QuotaUsageCounts = Record<QuotaFeature, number>;

export type QuotaUsageResolver = (params: {
  db: PrismaClient | Prisma.TransactionClient;
  familyId: string;
  userId: string;
}) => Promise<QuotaUsageCounts>;

const ZERO_USAGE: QuotaUsageCounts = { boards: 0, memories: 0, capsules: 0 };

let testResolver: QuotaUsageResolver | null = null;

/**
 * Count usage is derived from domain rows (including drafts/archives/sealed
 * items) under the caller's quota lock. Board/Memory/Capsule models land in
 * later tasks, so the foundation returns zero counts until those resolvers
 * are wired to the real tables.
 */
export async function resolveQuotaUsage(params: {
  db: PrismaClient | Prisma.TransactionClient;
  familyId: string;
  userId: string;
}): Promise<QuotaUsageCounts> {
  if (testResolver) return testResolver(params);
  return { ...ZERO_USAGE };
}

export function setQuotaUsageResolverForTests(resolver: QuotaUsageResolver | null): void {
  testResolver = resolver;
}
