import type { PrismaClient, User } from "@/generated/prisma/client";
import type { SetStorageCapInput } from "@/domain/schemas/quota";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { isPlatformSuperAdmin, type DbClient } from "@/server/families/family-access";
import { forbiddenError, notFoundOrNoAccessError } from "@/server/http/api-errors";
import {
  bytesToSafeNumber,
  getSystemStorageCapBytes,
  getSystemStorageUsage,
  toStoragePoolView,
  updateStoragePoolCeiling,
  type StoragePoolView,
} from "./storage-accounting";

export type StorageCapResult = {
  familyId: string;
  storageCapBytes: number;
  revision: number;
  systemCapBytes: number | null;
};

export type AdminStorageOverview = {
  system: {
    usedBytes: number;
    reservedBytes: number;
    pendingCleanupBytes: number;
    totalTrackedBytes: number;
    capBytes: number | null;
    remainingBytes: number | null;
  };
  families: Array<
    StoragePoolView & {
      familyId: string;
      familyName: string;
    }
  >;
};

async function requireFreshSuperAdmin(db: DbClient, actor: User): Promise<void> {
  const fresh = await db.user.findUnique({
    where: { id: actor.id },
    select: { status: true, platformRole: true },
  });
  if (!fresh || !isPlatformSuperAdmin({ status: fresh.status, platformRole: fresh.platformRole })) {
    throw forbiddenError();
  }
}

export async function setFamilyStorageCap(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  input: SetStorageCapInput;
  requestId: string;
}): Promise<StorageCapResult> {
  const { db, actor, familyId, input, requestId } = params;
  if (!isUuid(familyId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    await requireFreshSuperAdmin(tx, actor);
    const family = await tx.family.findUnique({ where: { id: familyId } });
    if (!family) throw notFoundOrNoAccessError();
    const { pool, previousCeilingBytes } = await updateStoragePoolCeiling({
      tx,
      familyId,
      expectedRevision: input.expectedRevision,
      ceilingBytes: BigInt(input.storageCapBytes),
    });
    const systemCap = getSystemStorageCapBytes();
    await writeAuditEvent(tx, {
      action: "storage_cap_change",
      actorUserId: actor.id,
      actorRoleSummary: "platform_super_admin",
      familyId,
      targetType: "family",
      targetId: familyId,
      outcome: "success",
      requestId,
      changeSummary: {
        previousCeilingBytes:
          previousCeilingBytes === null ? null : bytesToSafeNumber(previousCeilingBytes),
        newCeilingBytes: input.storageCapBytes,
        storageRevisionBefore: input.expectedRevision,
        storageRevisionAfter: pool.revision,
        systemCapBytes: systemCap === null ? null : bytesToSafeNumber(systemCap),
      },
    });
    return {
      familyId,
      storageCapBytes: input.storageCapBytes,
      revision: pool.revision,
      systemCapBytes: systemCap === null ? null : bytesToSafeNumber(systemCap),
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function getAdminStorageOverview(params: {
  db: PrismaClient;
  actor: User;
}): Promise<AdminStorageOverview> {
  const { db, actor } = params;
  await requireFreshSuperAdmin(db, actor);
  const [usage, systemCap, pools] = await Promise.all([
    getSystemStorageUsage(db),
    Promise.resolve(getSystemStorageCapBytes()),
    db.storagePool.findMany({
      include: { family: { select: { id: true, name: true } } },
      orderBy: [{ familyId: "asc" }],
    }),
  ]);
  const remaining =
    systemCap === null ? null : systemCap > usage.totalBytes ? systemCap - usage.totalBytes : 0n;
  return {
    system: {
      usedBytes: bytesToSafeNumber(usage.usedBytes),
      reservedBytes: bytesToSafeNumber(usage.reservedBytes),
      pendingCleanupBytes: bytesToSafeNumber(usage.pendingCleanupBytes),
      totalTrackedBytes: bytesToSafeNumber(usage.totalBytes),
      capBytes: systemCap === null ? null : bytesToSafeNumber(systemCap),
      remainingBytes: remaining === null ? null : bytesToSafeNumber(remaining),
    },
    families: pools.map((pool) => ({
      familyId: pool.familyId,
      familyName: pool.family.name,
      ...toStoragePoolView(pool),
    })),
  };
}
