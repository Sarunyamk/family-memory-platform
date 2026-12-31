import type { User } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/prisma";
import type { AccountRecoveryCodesStatus } from "../types";

/** Loads only active-batch metadata for the signed-in user; plaintext codes are never returned. */
export async function loadAccountRecoveryCodesPageData(params: {
  actor: User;
}): Promise<AccountRecoveryCodesStatus> {
  const db = getPrisma();
  const activeWhere = {
    userId: params.actor.id,
    usedAt: null,
    revokedAt: null,
  };
  const [activeCount, latestActive] = await Promise.all([
    db.recoveryCode.count({ where: activeWhere }),
    db.recoveryCode.findFirst({
      where: activeWhere,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: { createdAt: true },
    }),
  ]);
  return {
    activeCount,
    latestBatchCreatedAt: latestActive?.createdAt.toISOString() ?? null,
  };
}
