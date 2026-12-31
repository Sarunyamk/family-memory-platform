import type { PrismaClient, User } from "@/generated/prisma/client";
import type { QuotaRequestStatus } from "@/domain/constants/quotas";
import type { SetStorageCapInput } from "@/domain/schemas/quota";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { notFoundOrNoAccessError } from "@/server/http/api-errors";
import { requireFreshPlatformSuperAdmin } from "./storage-access";
import {
  bytesToSafeNumber,
  getSystemStorageCapBytes,
  getSystemStorageUsage,
  toStoragePoolView,
  updateStoragePoolCeiling,
  type StoragePoolView,
} from "./storage-accounting";
import { toStorageRequestView, type StorageRequestView } from "./storage-requests";

export type StorageCapResult = {
  familyId: string;
  storageCapBytes: number;
  revision: number;
  systemCapBytes: number | null;
};

export type AdminStorageRequestView = StorageRequestView & {
  familyName: string;
  requesterUsername: string;
  decidedByUsername: string | null;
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
  storageRequests: AdminStorageRequestView[];
};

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
    await requireFreshPlatformSuperAdmin(tx, actor);
    const family = await tx.family.findUnique({ where: { id: familyId } });
    if (!family) throw notFoundOrNoAccessError();
    const { pool, previousCeilingBytes } = await updateStoragePoolCeiling({
      tx,
      familyId,
      expectedRevision: input.expectedRevision,
      ceilingBytes: BigInt(input.storageCapBytes),
    });
    const now = new Date();
    const pending = await tx.storageRequest.findUnique({ where: { openKey: familyId } });
    let closedRequestId: string | null = null;
    let closedRequestStatus: QuotaRequestStatus | null = null;
    if (
      pending &&
      pending.status === "pending" &&
      pending.requestedBytes <= BigInt(input.storageCapBytes)
    ) {
      const closed = await tx.storageRequest.update({
        where: { id: pending.id },
        data: {
          status: "received",
          grantedBytes: BigInt(input.storageCapBytes),
          decidedByUserId: actor.id,
          decidedAt: now,
          closedAt: now,
          openKey: null,
          revision: { increment: 1 },
        },
      });
      closedRequestId = closed.id;
      closedRequestStatus = closed.status as QuotaRequestStatus;
    }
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
        previousCeilingBytes: bytesToSafeNumber(previousCeilingBytes),
        newCeilingBytes: input.storageCapBytes,
        storageRevisionBefore: input.expectedRevision,
        storageRevisionAfter: pool.revision,
        systemCapBytes: systemCap === null ? null : bytesToSafeNumber(systemCap),
        closedRequestId,
        closedRequestStatus,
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
  await requireFreshPlatformSuperAdmin(db, actor);
  const [usage, systemCap, families, requestRows] = await Promise.all([
    getSystemStorageUsage(db),
    Promise.resolve(getSystemStorageCapBytes()),
    db.family.findMany({
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: { id: true, name: true, storagePool: true },
    }),
    db.storageRequest.findMany({
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 100,
      select: {
        id: true,
        familyId: true,
        requesterUserId: true,
        requestedBytes: true,
        reason: true,
        status: true,
        grantedBytes: true,
        decidedByUserId: true,
        decidedAt: true,
        decisionReason: true,
        closedAt: true,
        revision: true,
        createdAt: true,
        updatedAt: true,
        requester: { select: { username: true } },
        decidedBy: { select: { username: true } },
      },
    }),
  ]);
  const remaining =
    systemCap === null ? null : systemCap > usage.totalBytes ? systemCap - usage.totalBytes : 0n;
  const familyNames = new Map(families.map((family) => [family.id, family.name]));
  return {
    system: {
      usedBytes: bytesToSafeNumber(usage.usedBytes),
      reservedBytes: bytesToSafeNumber(usage.reservedBytes),
      pendingCleanupBytes: bytesToSafeNumber(usage.pendingCleanupBytes),
      totalTrackedBytes: bytesToSafeNumber(usage.totalBytes),
      capBytes: systemCap === null ? null : bytesToSafeNumber(systemCap),
      remainingBytes: remaining === null ? null : bytesToSafeNumber(remaining),
    },
    families: families.map((family) => ({
      familyId: family.id,
      familyName: family.name,
      ...toStoragePoolView(family.storagePool),
    })),
    storageRequests: requestRows.map((row) => ({
      ...toStorageRequestView(row),
      familyName: familyNames.get(row.familyId) ?? row.familyId,
      requesterUsername: row.requester.username ?? row.requesterUserId,
      decidedByUsername: row.decidedBy?.username ?? null,
    })),
  };
}
