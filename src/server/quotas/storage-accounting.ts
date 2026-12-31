import type {
  Prisma,
  PrismaClient,
  StoragePool,
  StorageReservation,
} from "@/generated/prisma/client";
import { DEFAULT_FAMILY_STORAGE_CAP_BYTES } from "@/domain/constants/quotas";
import { computeStorageRemainingBytes } from "@/domain/quotas/quota-rules";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { getStorageEnv } from "@/server/env";
import type { DbClient } from "@/server/families/family-access";
import {
  revisionConflictError,
  storageCapExceededError,
  storageFullError,
} from "@/server/http/api-errors";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";

export type StoragePoolView = {
  usedBytes: number;
  reservedBytes: number;
  pendingCleanupBytes: number;
  ceilingBytes: number;
  remainingBytes: number;
  revision: number;
};

export type SystemStorageUsage = {
  usedBytes: bigint;
  reservedBytes: bigint;
  pendingCleanupBytes: bigint;
  totalBytes: bigint;
};

export function bytesToSafeNumber(value: bigint): number {
  if (value < 0n || value > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error("Byte value exceeds safe integer range");
  }
  return Number(value);
}

function assertNonNegative(value: bigint, label: string): void {
  if (value < 0n) throw new Error(`Storage ledger underflow: ${label}`);
}

export function getSystemStorageCapBytes(): bigint | null {
  const raw = getStorageEnv().SYSTEM_STORAGE_CAP_BYTES;
  return raw ? BigInt(raw) : null;
}

export async function lockStorageScope(
  tx: Prisma.TransactionClient,
  familyId: string,
): Promise<void> {
  // Always acquire system then family lock to keep concurrent capacity checks
  // across Families serialized without deadlocks.
  await acquireTransactionAdvisoryLock(tx, "storage:system");
  await acquireTransactionAdvisoryLock(tx, `storage:family:${familyId}`);
}

export function getEffectiveStorageCeilingBytes(
  pool: Pick<StoragePool, "ceilingBytes"> | null,
): bigint {
  return pool?.ceilingBytes ?? BigInt(DEFAULT_FAMILY_STORAGE_CAP_BYTES);
}

export async function ensureStoragePool(
  tx: Prisma.TransactionClient,
  familyId: string,
): Promise<StoragePool> {
  return tx.storagePool.upsert({
    where: { familyId },
    create: { familyId, ceilingBytes: BigInt(DEFAULT_FAMILY_STORAGE_CAP_BYTES) },
    update: {},
  });
}

export async function getSystemStorageUsage(db: DbClient): Promise<SystemStorageUsage> {
  const aggregate = await db.storagePool.aggregate({
    _sum: { usedBytes: true, reservedBytes: true, pendingCleanupBytes: true },
  });
  const usedBytes = aggregate._sum.usedBytes ?? 0n;
  const reservedBytes = aggregate._sum.reservedBytes ?? 0n;
  const pendingCleanupBytes = aggregate._sum.pendingCleanupBytes ?? 0n;
  return {
    usedBytes,
    reservedBytes,
    pendingCleanupBytes,
    totalBytes: usedBytes + reservedBytes + pendingCleanupBytes,
  };
}

async function assertStorageCapacityWithinLimits(
  tx: Prisma.TransactionClient,
  params: { familyId: string; addBytes: bigint },
): Promise<void> {
  const { familyId, addBytes } = params;
  if (addBytes === 0n) return;
  const pool = await ensureStoragePool(tx, familyId);
  const familyTracked = pool.usedBytes + pool.reservedBytes + pool.pendingCleanupBytes;
  if (familyTracked + addBytes > getEffectiveStorageCeilingBytes(pool)) {
    throw storageFullError();
  }
  const systemCap = getSystemStorageCapBytes();
  if (systemCap !== null) {
    const system = await getSystemStorageUsage(tx);
    if (system.totalBytes + addBytes > systemCap) throw storageFullError();
  }
}

export function toStoragePoolView(pool: StoragePool | null): StoragePoolView {
  const usedBytes = pool?.usedBytes ?? 0n;
  const reservedBytes = pool?.reservedBytes ?? 0n;
  const pendingCleanupBytes = pool?.pendingCleanupBytes ?? 0n;
  const ceilingBytes = getEffectiveStorageCeilingBytes(pool);
  const remaining = computeStorageRemainingBytes(
    ceilingBytes,
    usedBytes,
    reservedBytes,
    pendingCleanupBytes,
  );
  return {
    usedBytes: bytesToSafeNumber(usedBytes),
    reservedBytes: bytesToSafeNumber(reservedBytes),
    pendingCleanupBytes: bytesToSafeNumber(pendingCleanupBytes),
    ceilingBytes: bytesToSafeNumber(ceilingBytes),
    remainingBytes: bytesToSafeNumber(remaining),
    revision: pool?.revision ?? 1,
  };
}

export async function getStoragePoolView(db: DbClient, familyId: string): Promise<StoragePoolView> {
  const pool = await db.storagePool.findUnique({ where: { familyId } });
  return toStoragePoolView(pool);
}

/**
 * Reserves bytes for a new media upload before a presigned URL is issued.
 * Reservation size is the declared size or the purpose input ceiling; final
 * output bytes replace it atomically at completion.
 */
export async function reserveMediaUploadStorage(params: {
  tx: Prisma.TransactionClient;
  familyId: string;
  uploadId: string;
  bytes: bigint;
  expiresAt: Date;
}): Promise<StorageReservation> {
  const { tx, familyId, uploadId, bytes, expiresAt } = params;
  if (bytes < 0n) throw new Error("Reservation bytes must be non-negative");
  await lockStorageScope(tx, familyId);
  await assertStorageCapacityWithinLimits(tx, { familyId, addBytes: bytes });
  const pool = await ensureStoragePool(tx, familyId);
  assertNonNegative(pool.reservedBytes + bytes, "reservedBytes");
  await tx.storagePool.update({
    where: { familyId },
    data: {
      reservedBytes: pool.reservedBytes + bytes,
      revision: { increment: 1 },
    },
  });
  return tx.storageReservation.create({
    data: {
      familyId,
      kind: "media_upload",
      refId: uploadId,
      state: "active",
      bytes,
      expiresAt,
    },
  });
}

export async function resizeMediaUploadReservation(params: {
  tx: Prisma.TransactionClient;
  familyId: string;
  uploadId: string;
  newBytes: bigint;
  expiresAt?: Date;
}): Promise<StorageReservation> {
  const { tx, familyId, uploadId, newBytes, expiresAt } = params;
  if (newBytes < 0n) throw new Error("Reservation bytes must be non-negative");
  await lockStorageScope(tx, familyId);
  const reservation = await tx.storageReservation.findUnique({
    where: { kind_refId: { kind: "media_upload", refId: uploadId } },
  });
  if (!reservation || reservation.state !== "active") {
    throw new Error("Active upload storage reservation was not found");
  }
  const delta = newBytes - reservation.bytes;
  if (delta > 0n) {
    await assertStorageCapacityWithinLimits(tx, { familyId, addBytes: delta });
  }
  const pool = await ensureStoragePool(tx, familyId);
  const nextReserved = pool.reservedBytes + delta;
  assertNonNegative(nextReserved, "reservedBytes");
  if (delta !== 0n) {
    await tx.storagePool.update({
      where: { familyId },
      data: { reservedBytes: nextReserved, revision: { increment: 1 } },
    });
  }
  return tx.storageReservation.update({
    where: { id: reservation.id },
    data: {
      bytes: newBytes,
      ...(expiresAt ? { expiresAt } : {}),
    },
  });
}

/**
 * Commits a successful media upload: releases the peak reservation
 * (input + output) and records output bytes as permanently used storage.
 */
export async function commitMediaUploadReservation(params: {
  tx: Prisma.TransactionClient;
  familyId: string;
  uploadId: string;
  outputBytes: bigint;
}): Promise<void> {
  const { tx, familyId, uploadId, outputBytes } = params;
  if (outputBytes < 0n) throw new Error("Output bytes must be non-negative");
  await lockStorageScope(tx, familyId);
  const reservation = await tx.storageReservation.findUnique({
    where: { kind_refId: { kind: "media_upload", refId: uploadId } },
  });
  if (!reservation || reservation.state !== "active") {
    throw new Error("Active upload storage reservation was not found");
  }
  const pool = await ensureStoragePool(tx, familyId);
  const nextReserved = pool.reservedBytes - reservation.bytes;
  assertNonNegative(nextReserved, "reservedBytes");
  await tx.storagePool.update({
    where: { familyId },
    data: {
      usedBytes: pool.usedBytes + outputBytes,
      reservedBytes: nextReserved,
      revision: { increment: 1 },
    },
  });
  await tx.storageReservation.update({
    where: { id: reservation.id },
    data: { state: "released", bytes: 0n, expiresAt: null },
  });
}

/**
 * Moves any held upload reservation to pending-cleanup bytes (used when the
 * temp input still exists) or releases it (when no temp object remains).
 */
export async function convertUploadReservationToPendingCleanup(params: {
  tx: Prisma.TransactionClient;
  familyId: string;
  uploadId: string;
  pendingBytes: bigint | null;
}): Promise<void> {
  const { tx, familyId, uploadId, pendingBytes } = params;
  if (pendingBytes !== null && pendingBytes < 0n) {
    throw new Error("Pending cleanup bytes must be non-negative");
  }
  await lockStorageScope(tx, familyId);
  const reservation = await tx.storageReservation.findUnique({
    where: { kind_refId: { kind: "media_upload", refId: uploadId } },
  });
  const pool = await ensureStoragePool(tx, familyId);
  let nextReserved = pool.reservedBytes;
  let nextPending = pool.pendingCleanupBytes;
  const existingHeld = reservation && reservation.state !== "released" ? reservation.bytes : 0n;
  if (reservation?.state === "active") nextReserved -= reservation.bytes;
  if (reservation?.state === "pending_cleanup") nextPending -= reservation.bytes;
  assertNonNegative(nextReserved, "reservedBytes");
  assertNonNegative(nextPending, "pendingCleanupBytes");
  const targetBytes = pendingBytes === null ? existingHeld : pendingBytes;
  nextPending += targetBytes;
  await tx.storagePool.update({
    where: { familyId },
    data: {
      reservedBytes: nextReserved,
      pendingCleanupBytes: nextPending,
      revision: { increment: 1 },
    },
  });
  if (reservation) {
    await tx.storageReservation.update({
      where: { id: reservation.id },
      data:
        targetBytes > 0n
          ? { state: "pending_cleanup", bytes: targetBytes }
          : { state: "released", bytes: 0n, expiresAt: null },
    });
  } else if (targetBytes > 0n) {
    await tx.storageReservation.create({
      data: {
        familyId,
        kind: "media_upload",
        refId: uploadId,
        state: "pending_cleanup",
        bytes: targetBytes,
      },
    });
  }
}

export async function releaseUploadStorageReservation(params: {
  tx: Prisma.TransactionClient;
  familyId: string;
  uploadId: string;
}): Promise<boolean> {
  const { tx, familyId, uploadId } = params;
  await lockStorageScope(tx, familyId);
  const reservation = await tx.storageReservation.findUnique({
    where: { kind_refId: { kind: "media_upload", refId: uploadId } },
  });
  if (!reservation || reservation.state === "released") return false;
  const pool = await ensureStoragePool(tx, familyId);
  let nextReserved = pool.reservedBytes;
  let nextPending = pool.pendingCleanupBytes;
  if (reservation.state === "active") nextReserved -= reservation.bytes;
  if (reservation.state === "pending_cleanup") nextPending -= reservation.bytes;
  assertNonNegative(nextReserved, "reservedBytes");
  assertNonNegative(nextPending, "pendingCleanupBytes");
  await tx.storagePool.update({
    where: { familyId },
    data: {
      reservedBytes: nextReserved,
      pendingCleanupBytes: nextPending,
      revision: { increment: 1 },
    },
  });
  await tx.storageReservation.update({
    where: { id: reservation.id },
    data: { state: "released", bytes: 0n, expiresAt: null },
  });
  return true;
}

/**
 * Atomically releases the previous upload reservation and reserves bytes for
 * a retry. Returns false after committing the release when capacity is
 * insufficient, so the retry route can fail with STORAGE_FULL without keeping
 * stale bytes locked.
 */
export async function renewMediaUploadStorageReservation(params: {
  tx: Prisma.TransactionClient;
  familyId: string;
  uploadId: string;
  newBytes: bigint;
  expiresAt: Date;
}): Promise<boolean> {
  const { tx, familyId, uploadId, newBytes, expiresAt } = params;
  if (newBytes < 0n) throw new Error("Reservation bytes must be non-negative");
  await lockStorageScope(tx, familyId);
  const reservation = await tx.storageReservation.findUnique({
    where: { kind_refId: { kind: "media_upload", refId: uploadId } },
  });
  const pool = await ensureStoragePool(tx, familyId);
  const oldHeld = reservation && reservation.state !== "released" ? reservation.bytes : 0n;
  let baseReserved = pool.reservedBytes;
  let basePending = pool.pendingCleanupBytes;
  if (reservation?.state === "active") baseReserved -= reservation.bytes;
  if (reservation?.state === "pending_cleanup") basePending -= reservation.bytes;
  assertNonNegative(baseReserved, "reservedBytes");
  assertNonNegative(basePending, "pendingCleanupBytes");

  let fits = true;
  if (
    pool.usedBytes + baseReserved + basePending + newBytes >
    getEffectiveStorageCeilingBytes(pool)
  ) {
    fits = false;
  }
  if (fits) {
    const systemCap = getSystemStorageCapBytes();
    if (systemCap !== null) {
      const system = await getSystemStorageUsage(tx);
      if (system.totalBytes - oldHeld + newBytes > systemCap) fits = false;
    }
  }

  if (!fits) {
    await tx.storagePool.update({
      where: { familyId },
      data: {
        reservedBytes: baseReserved,
        pendingCleanupBytes: basePending,
        revision: { increment: 1 },
      },
    });
    if (reservation) {
      await tx.storageReservation.update({
        where: { id: reservation.id },
        data: { state: "released", bytes: 0n, expiresAt: null },
      });
    }
    return false;
  }

  await tx.storagePool.update({
    where: { familyId },
    data: {
      reservedBytes: baseReserved + newBytes,
      pendingCleanupBytes: basePending,
      revision: { increment: 1 },
    },
  });
  if (reservation) {
    await tx.storageReservation.update({
      where: { id: reservation.id },
      data: { state: "active", bytes: newBytes, expiresAt },
    });
  } else {
    await tx.storageReservation.create({
      data: {
        familyId,
        kind: "media_upload",
        refId: uploadId,
        state: "active",
        bytes: newBytes,
        expiresAt,
      },
    });
  }
  return true;
}

/**
 * Sets the Family storage ceiling. Lowering below current usage is allowed:
 * existing files remain readable and new reservations are blocked until the
 * pool falls below the ceiling. The optional system cap bounds every Family.
 */
export async function updateStoragePoolCeiling(params: {
  tx: Prisma.TransactionClient;
  familyId: string;
  expectedRevision?: number;
  ceilingBytes: bigint;
}): Promise<{ pool: StoragePool; previousCeilingBytes: bigint }> {
  const { tx, familyId, expectedRevision, ceilingBytes } = params;
  if (ceilingBytes < 0n) throw new Error("Storage ceiling must be non-negative");
  await lockStorageScope(tx, familyId);
  const pool = await ensureStoragePool(tx, familyId);
  if (expectedRevision !== undefined && pool.revision !== expectedRevision) {
    throw revisionConflictError();
  }
  const previousCeilingBytes = getEffectiveStorageCeilingBytes(pool);
  const systemCap = getSystemStorageCapBytes();
  if (systemCap !== null && ceilingBytes > systemCap) throw storageCapExceededError();
  const updated = await tx.storagePool.update({
    where: { familyId },
    data: { ceilingBytes, revision: { increment: 1 } },
  });
  return { pool: updated, previousCeilingBytes };
}

/**
 * Internal reconciliation hook: recomputes the Family pool from retained
 * media variant bytes and reservation rows. Used by Ops jobs/tests; does not
 * delete files or change content visibility.
 */
export async function reconcileFamilyStoragePool(params: {
  db: PrismaClient;
  familyId: string;
}): Promise<StoragePoolView> {
  const { db, familyId } = params;
  return db.$transaction(async (tx) => {
    await lockStorageScope(tx, familyId);
    const pool = await ensureStoragePool(tx, familyId);
    const variantAggregate = await tx.mediaVariant.aggregate({
      where: { media: { familyId, status: "ready" } },
      _sum: { bytes: true },
    });
    const usedBytes = BigInt(variantAggregate._sum.bytes ?? 0);
    const active = await tx.storageReservation.aggregate({
      where: { familyId, state: "active" },
      _sum: { bytes: true },
    });
    const pending = await tx.storageReservation.aggregate({
      where: { familyId, state: "pending_cleanup" },
      _sum: { bytes: true },
    });
    const reservedBytes = active._sum.bytes ?? 0n;
    const pendingCleanupBytes = pending._sum.bytes ?? 0n;
    const changed =
      pool.usedBytes !== usedBytes ||
      pool.reservedBytes !== reservedBytes ||
      pool.pendingCleanupBytes !== pendingCleanupBytes;
    if (!changed) return toStoragePoolView(pool);
    const updated = await tx.storagePool.update({
      where: { familyId },
      data: {
        usedBytes,
        reservedBytes,
        pendingCleanupBytes,
        revision: { increment: 1 },
      },
    });
    return toStoragePoolView(updated);
  }, DB_TRANSACTION_OPTIONS);
}
