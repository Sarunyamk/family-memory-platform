import { randomUUID } from "node:crypto";
import type { PrismaClient, StorageRequest, User } from "@/generated/prisma/client";
import { QUOTA_AUDIT_ACTIONS, type QuotaRequestStatus } from "@/domain/constants/quotas";
import type {
  ApproveStorageRequestInput,
  CancelStorageRequestInput,
  CreateStorageRequestInput,
  ListStorageRequestsQuery,
  RejectStorageRequestInput,
} from "@/domain/schemas/quota";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import {
  forbiddenError,
  notFoundOrNoAccessError,
  quotaRequestPendingError,
  revisionConflictError,
  stateConflictError,
  validationFailedError,
} from "@/server/http/api-errors";
import { decodeTimeIdCursor, encodeTimeIdCursor } from "@/server/http/time-id-cursor";
import {
  isPlatformSuperAdmin,
  requireActiveFamilyMembership,
  requireFamilyMemberOrSuperAdmin,
  type DbClient,
} from "@/server/families/family-access";
import { requireFreshPlatformSuperAdmin } from "./storage-access";
import {
  bytesToSafeNumber,
  ensureStoragePool,
  getEffectiveStorageCeilingBytes,
  lockStorageScope,
  toStoragePoolView,
  updateStoragePoolCeiling,
  type StoragePoolView,
} from "./storage-accounting";

export type StorageRequestView = {
  requestId: string;
  familyId: string;
  requesterUserId: string;
  requestedBytes: number;
  reason: string | null;
  status: QuotaRequestStatus;
  grantedBytes: number | null;
  decidedByUserId: string | null;
  decidedAt: string | null;
  decisionReason: string | null;
  closedAt: string | null;
  revision: number;
  createdAt: string;
  updatedAt: string;
};

export type StorageRequestListData = {
  requests: StorageRequestView[];
  pageInfo: { nextCursor: string | null; hasMore: boolean };
};

export type ApproveStorageRequestResult = {
  request: StorageRequestView;
  storage: StoragePoolView;
};

function toIso(value: Date | null): string | null {
  return value ? value.toISOString() : null;
}

type StorageRequestViewRow = Pick<
  StorageRequest,
  | "id"
  | "familyId"
  | "requesterUserId"
  | "requestedBytes"
  | "reason"
  | "status"
  | "grantedBytes"
  | "decidedByUserId"
  | "decidedAt"
  | "decisionReason"
  | "closedAt"
  | "revision"
  | "createdAt"
  | "updatedAt"
>;

export function toStorageRequestView(row: StorageRequestViewRow): StorageRequestView {
  return {
    requestId: row.id,
    familyId: row.familyId,
    requesterUserId: row.requesterUserId,
    requestedBytes: bytesToSafeNumber(row.requestedBytes),
    reason: row.reason,
    status: row.status as QuotaRequestStatus,
    grantedBytes: row.grantedBytes === null ? null : bytesToSafeNumber(row.grantedBytes),
    decidedByUserId: row.decidedByUserId,
    decidedAt: toIso(row.decidedAt),
    decisionReason: row.decisionReason,
    closedAt: toIso(row.closedAt),
    revision: row.revision,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function isP2002(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

function storageRequestOpenKey(familyId: string): string {
  return familyId;
}

function storageActorRoleSummary(actor: User, roles?: readonly string[]): string {
  if (isPlatformSuperAdmin(actor)) return "platform_super_admin";
  if (roles?.includes("family_owner")) return "family_owner";
  return roles?.[0] ?? "user";
}

async function requireCurrentFamilyOwner(
  db: DbClient,
  actor: User,
  familyId: string,
): Promise<{ actor: User; roles: readonly string[] }> {
  const member = await requireActiveFamilyMembership(db, actor, familyId);
  if (!member.membership.roles.includes("family_owner")) throw forbiddenError();
  return { actor: member.actor, roles: member.membership.roles };
}

function resolveStorageRequestRow(row: StorageRequestViewRow): StorageRequestView {
  return toStorageRequestView(row);
}

export async function createStorageRequest(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  input: CreateStorageRequestInput;
  requestId: string;
}): Promise<StorageRequestView> {
  const { db, actor, familyId, input, requestId } = params;
  if (!isUuid(familyId)) throw notFoundOrNoAccessError();
  try {
    return await db.$transaction(async (tx) => {
      await lockStorageScope(tx, familyId);
      const member = await requireCurrentFamilyOwner(tx, actor, familyId);
      const pool = await tx.storagePool.findUnique({ where: { familyId } });
      const currentCeilingBytes = getEffectiveStorageCeilingBytes(pool);
      if (BigInt(input.requestedBytes) <= currentCeilingBytes) {
        throw validationFailedError([
          { field: "requestedBytes", code: "MUST_EXCEED_CURRENT_CEILING" },
        ]);
      }
      const openKey = storageRequestOpenKey(familyId);
      const existingPending = await tx.storageRequest.findUnique({ where: { openKey } });
      if (existingPending) throw quotaRequestPendingError();
      const now = new Date();
      const request = await tx.storageRequest.create({
        data: {
          id: randomUUID(),
          familyId,
          requesterUserId: member.actor.id,
          requestedBytes: BigInt(input.requestedBytes),
          reason: input.reason ?? null,
          status: "pending",
          openKey,
          revision: 1,
          createdAt: now,
          updatedAt: now,
        },
      });
      await writeAuditEvent(tx, {
        action: QUOTA_AUDIT_ACTIONS.storageRequest,
        actorUserId: member.actor.id,
        actorRoleSummary: storageActorRoleSummary(member.actor, member.roles),
        familyId,
        targetType: "storage_request",
        targetId: request.id,
        outcome: "success",
        requestId,
        changeSummary: {
          requestedBytes: input.requestedBytes,
          currentCeilingBytes: bytesToSafeNumber(currentCeilingBytes),
          status: "pending",
          requestRevision: 1,
        },
      });
      return resolveStorageRequestRow(request);
    }, DB_TRANSACTION_OPTIONS);
  } catch (error) {
    if (isP2002(error)) throw quotaRequestPendingError();
    throw error;
  }
}

export async function cancelStorageRequest(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  requestId: string;
  input: CancelStorageRequestInput;
  requestIdForAudit: string;
}): Promise<StorageRequestView> {
  const { db, actor, familyId, requestId, input, requestIdForAudit } = params;
  if (!isUuid(familyId) || !isUuid(requestId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    await lockStorageScope(tx, familyId);
    const member = await requireCurrentFamilyOwner(tx, actor, familyId);
    const request = await tx.storageRequest.findFirst({ where: { id: requestId, familyId } });
    if (!request || request.requesterUserId !== member.actor.id) throw notFoundOrNoAccessError();
    if (
      input.expectedRequestRevision !== undefined &&
      request.revision !== input.expectedRequestRevision
    ) {
      throw revisionConflictError();
    }
    if (request.status !== "pending") {
      throw stateConflictError("ยกเลิกได้เฉพาะคำขอที่รอพิจารณา");
    }
    const now = new Date();
    const updated = await tx.storageRequest.update({
      where: { id: request.id },
      data: {
        status: "cancelled",
        openKey: null,
        closedAt: now,
        revision: { increment: 1 },
      },
    });
    await writeAuditEvent(tx, {
      action: QUOTA_AUDIT_ACTIONS.storageRequestCancel,
      actorUserId: member.actor.id,
      actorRoleSummary: storageActorRoleSummary(member.actor, member.roles),
      familyId,
      targetType: "storage_request",
      targetId: request.id,
      outcome: "success",
      requestId: requestIdForAudit,
      changeSummary: {
        requestedBytes: bytesToSafeNumber(request.requestedBytes),
        previousStatus: request.status,
        newStatus: "cancelled",
        requestRevisionBefore: request.revision,
        requestRevisionAfter: updated.revision,
      },
    });
    return resolveStorageRequestRow(updated);
  }, DB_TRANSACTION_OPTIONS);
}

export async function approveStorageRequest(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  requestId: string;
  input: ApproveStorageRequestInput;
  requestIdForAudit: string;
}): Promise<ApproveStorageRequestResult> {
  const { db, actor, familyId, requestId, input, requestIdForAudit } = params;
  if (!isUuid(familyId) || !isUuid(requestId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    await lockStorageScope(tx, familyId);
    await requireFreshPlatformSuperAdmin(tx, actor);
    const request = await tx.storageRequest.findFirst({ where: { id: requestId, familyId } });
    if (!request) throw notFoundOrNoAccessError();
    if (request.status !== "pending") {
      throw stateConflictError("คำขอนี้ไม่ได้อยู่ในสถานะรอพิจารณา");
    }
    if (request.revision !== input.expectedRequestRevision) throw revisionConflictError();
    const poolBefore = await ensureStoragePool(tx, familyId);
    const currentCeilingBytes = getEffectiveStorageCeilingBytes(poolBefore);
    if (BigInt(input.grantedBytes) <= currentCeilingBytes) {
      throw validationFailedError([{ field: "grantedBytes", code: "MUST_EXCEED_CURRENT_CEILING" }]);
    }
    const { pool, previousCeilingBytes } = await updateStoragePoolCeiling({
      tx,
      familyId,
      ceilingBytes: BigInt(input.grantedBytes),
    });
    const now = new Date();
    const updatedRequest = await tx.storageRequest.update({
      where: { id: request.id },
      data: {
        status: "approved",
        grantedBytes: BigInt(input.grantedBytes),
        decidedByUserId: actor.id,
        decidedAt: now,
        decisionReason: null,
        closedAt: now,
        openKey: null,
        revision: { increment: 1 },
      },
    });
    await writeAuditEvent(tx, {
      action: QUOTA_AUDIT_ACTIONS.storageDecision,
      actorUserId: actor.id,
      actorRoleSummary: "platform_super_admin",
      familyId,
      targetType: "storage_request",
      targetId: request.id,
      outcome: "success",
      requestId: requestIdForAudit,
      changeSummary: {
        requesterUserId: request.requesterUserId,
        requestedBytes: bytesToSafeNumber(request.requestedBytes),
        grantedBytes: input.grantedBytes,
        previousStatus: "pending",
        newStatus: "approved",
        previousCeilingBytes: bytesToSafeNumber(previousCeilingBytes),
        newCeilingBytes: input.grantedBytes,
        poolRevisionBefore: poolBefore.revision,
        poolRevisionAfter: pool.revision,
        requestRevisionBefore: request.revision,
        requestRevisionAfter: updatedRequest.revision,
      },
    });
    return {
      request: resolveStorageRequestRow(updatedRequest),
      storage: toStoragePoolView(pool),
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function rejectStorageRequest(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  requestId: string;
  input: RejectStorageRequestInput;
  requestIdForAudit: string;
}): Promise<StorageRequestView> {
  const { db, actor, familyId, requestId, input, requestIdForAudit } = params;
  if (!isUuid(familyId) || !isUuid(requestId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    await lockStorageScope(tx, familyId);
    await requireFreshPlatformSuperAdmin(tx, actor);
    const request = await tx.storageRequest.findFirst({ where: { id: requestId, familyId } });
    if (!request) throw notFoundOrNoAccessError();
    if (request.status !== "pending") {
      throw stateConflictError("คำขอนี้ไม่ได้อยู่ในสถานะรอพิจารณา");
    }
    if (request.revision !== input.expectedRequestRevision) throw revisionConflictError();
    const now = new Date();
    const updated = await tx.storageRequest.update({
      where: { id: request.id },
      data: {
        status: "rejected",
        grantedBytes: null,
        decidedByUserId: actor.id,
        decidedAt: now,
        decisionReason: input.reason ?? null,
        closedAt: now,
        openKey: null,
        revision: { increment: 1 },
      },
    });
    await writeAuditEvent(tx, {
      action: QUOTA_AUDIT_ACTIONS.storageDecision,
      actorUserId: actor.id,
      actorRoleSummary: "platform_super_admin",
      familyId,
      targetType: "storage_request",
      targetId: request.id,
      outcome: "success",
      ...(input.reason ? { reason: input.reason } : {}),
      requestId: requestIdForAudit,
      changeSummary: {
        requesterUserId: request.requesterUserId,
        requestedBytes: bytesToSafeNumber(request.requestedBytes),
        grantedBytes: null,
        previousStatus: "pending",
        newStatus: "rejected",
        requestRevisionBefore: request.revision,
        requestRevisionAfter: updated.revision,
        decisionReason: input.reason ?? null,
      },
    });
    return resolveStorageRequestRow(updated);
  }, DB_TRANSACTION_OPTIONS);
}

export async function listStorageRequests(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  query: ListStorageRequestsQuery;
}): Promise<StorageRequestListData> {
  const { db, actor, familyId, query } = params;
  if (!isUuid(familyId)) throw notFoundOrNoAccessError();
  const context = await requireFamilyMemberOrSuperAdmin(db, actor, familyId);
  if (!context.isSuperAdmin && !context.membership?.roles.includes("family_owner")) {
    throw forbiddenError();
  }
  const limit = query.limit ?? 20;
  const cursorScope = `storage-requests:${familyId}:${query.status ?? "*"}`;
  const cursor = query.cursor ? decodeTimeIdCursor(cursorScope, query.cursor) : null;
  const rows = await db.storageRequest.findMany({
    where: {
      familyId,
      ...(query.status ? { status: query.status } : {}),
      ...(cursor
        ? {
            OR: [
              { createdAt: { lt: cursor.createdAt } },
              { createdAt: cursor.createdAt, id: { lt: cursor.id } },
            ],
          }
        : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
  });
  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;
  const last = page[page.length - 1];
  return {
    requests: page.map(resolveStorageRequestRow),
    pageInfo: {
      nextCursor:
        hasMore && last
          ? encodeTimeIdCursor(cursorScope, { createdAt: last.createdAt, id: last.id })
          : null,
      hasMore,
    },
  };
}

export async function assertStorageRequestCreateReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  requestId?: string;
}): Promise<void> {
  const { db, actor, familyId, requestId } = params;
  if (!isUuid(familyId)) throw notFoundOrNoAccessError();
  const member = await requireCurrentFamilyOwner(db, actor, familyId);
  if (!requestId) return;
  if (!isUuid(requestId)) throw notFoundOrNoAccessError();
  const request = await db.storageRequest.findFirst({
    where: { id: requestId, familyId },
    select: { requesterUserId: true },
  });
  if (!request || request.requesterUserId !== member.actor.id) throw notFoundOrNoAccessError();
}

export async function assertStorageRequestReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  requestId: string;
  mode: "requester" | "manager";
}): Promise<void> {
  const { db, actor, familyId, requestId, mode } = params;
  if (!isUuid(familyId) || !isUuid(requestId)) throw notFoundOrNoAccessError();
  if (mode === "manager") {
    await requireFreshPlatformSuperAdmin(db, actor);
    const request = await db.storageRequest.findFirst({
      where: { id: requestId, familyId },
      select: { id: true },
    });
    if (!request) throw notFoundOrNoAccessError();
    return;
  }
  const member = await requireCurrentFamilyOwner(db, actor, familyId);
  const request = await db.storageRequest.findFirst({
    where: { id: requestId, familyId },
    select: { requesterUserId: true },
  });
  if (!request || request.requesterUserId !== member.actor.id) throw notFoundOrNoAccessError();
}
