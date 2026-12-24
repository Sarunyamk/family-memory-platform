import { randomUUID } from "node:crypto";
import type { Prisma, PrismaClient, Quota, QuotaRequest, User } from "@/generated/prisma/client";
import {
  DEFAULT_QUOTA_CEILINGS,
  QUOTA_AUDIT_ACTIONS,
  QUOTA_FEATURES,
  QUOTA_MEDIA_CAPS,
  type QuotaFeature,
  type QuotaRequestStatus,
} from "@/domain/constants/quotas";
import {
  canCreateQuotaItem,
  computeQuotaRemaining,
  doesCeilingSatisfyRequest,
} from "@/domain/quotas/quota-rules";
import type {
  ApproveQuotaRequestInput,
  CancelQuotaRequestInput,
  CreateQuotaRequestInput,
  DirectAdjustQuotaInput,
  GetFamilyQuotasQuery,
  ListQuotaRequestsQuery,
  RejectQuotaRequestInput,
} from "@/domain/schemas/quota";
import { isUuid } from "@/lib/validation/is-uuid";
import { writeAuditEvent } from "@/server/audit/write-audit-event";
import { acquireTransactionAdvisoryLock } from "@/server/db/advisory-lock";
import { DB_TRANSACTION_OPTIONS } from "@/server/db/transaction-options";
import { actorHasCapability } from "@/server/families/evaluate-member-capabilities";
import {
  isPlatformSuperAdmin,
  requireActiveFamilyMembership,
  requireFamilyMemberOrSuperAdmin,
  type DbClient,
} from "@/server/families/family-access";
import { decodeTimeIdCursor, encodeTimeIdCursor } from "@/server/http/time-id-cursor";
import {
  forbiddenError,
  notFoundOrNoAccessError,
  quotaCountFullError,
  quotaRequestPendingError,
  revisionConflictError,
  stateConflictError,
  validationFailedError,
} from "@/server/http/api-errors";
import { resolveQuotaUsage } from "./quota-usage";
import { getStoragePoolView, type StoragePoolView } from "./storage-accounting";

export type QuotaFeatureView = {
  feature: QuotaFeature;
  used: number;
  ceiling: number;
  remaining: number;
  revision: number;
};

export type FamilyQuotasView = {
  familyId: string;
  userId: string;
  quotas: QuotaFeatureView[];
  mediaCaps: typeof QUOTA_MEDIA_CAPS;
  storage: StoragePoolView;
};

export type QuotaRequestView = {
  requestId: string;
  familyId: string;
  userId: string;
  feature: QuotaFeature;
  requestedCeiling: number;
  reason: string | null;
  status: QuotaRequestStatus;
  grantedCeiling: number | null;
  decidedByUserId: string | null;
  decidedAt: string | null;
  decisionReason: string | null;
  closedAt: string | null;
  revision: number;
  createdAt: string;
  updatedAt: string;
};

export type QuotaRecordView = {
  familyId: string;
  userId: string;
  feature: QuotaFeature;
  ceiling: number;
  revision: number;
  updatedAt: string;
};

export type ApproveQuotaRequestResult = {
  request: QuotaRequestView;
  quota: QuotaRecordView;
};

export type DirectAdjustQuotaResult = {
  quota: QuotaRecordView;
  closedRequest: QuotaRequestView | null;
};

function isP2002(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

function quotaOpenKey(familyId: string, userId: string, feature: QuotaFeature): string {
  return `${familyId}:${userId}:${feature}`;
}

function actorRoleSummary(actor: User, roles?: readonly string[]): string {
  if (isPlatformSuperAdmin(actor)) return "platform_super_admin";
  if (roles?.includes("family_owner")) return "family_owner";
  return roles?.[0] ?? "user";
}

function toIso(value: Date | null): string | null {
  return value ? value.toISOString() : null;
}

function toQuotaRequestView(row: QuotaRequest): QuotaRequestView {
  return {
    requestId: row.id,
    familyId: row.familyId,
    userId: row.userId,
    feature: row.feature as QuotaFeature,
    requestedCeiling: row.requestedCeiling,
    reason: row.reason,
    status: row.status as QuotaRequestStatus,
    grantedCeiling: row.grantedCeiling,
    decidedByUserId: row.decidedByUserId,
    decidedAt: toIso(row.decidedAt),
    decisionReason: row.decisionReason,
    closedAt: toIso(row.closedAt),
    revision: row.revision,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toQuotaRecordView(row: Quota): QuotaRecordView {
  return {
    familyId: row.familyId,
    userId: row.userId,
    feature: row.feature as QuotaFeature,
    ceiling: row.ceiling,
    revision: row.revision,
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function ensureQuotaRow(
  tx: Prisma.TransactionClient,
  familyId: string,
  userId: string,
  feature: QuotaFeature,
): Promise<Quota> {
  const existing = await tx.quota.findUnique({
    where: { familyId_userId_feature: { familyId, userId, feature } },
  });
  if (existing) return existing;
  return tx.quota.create({
    data: {
      familyId,
      userId,
      feature,
      ceiling: DEFAULT_QUOTA_CEILINGS[feature],
      revision: 1,
    },
  });
}

export async function requireQuotaManagerAccess(
  db: DbClient,
  actor: User,
  familyId: string,
): Promise<Awaited<ReturnType<typeof requireFamilyMemberOrSuperAdmin>>> {
  if (!isUuid(familyId)) throw notFoundOrNoAccessError();
  const context = await requireFamilyMemberOrSuperAdmin(db, actor, familyId);
  if (context.isSuperAdmin) return context;
  const allowed = await actorHasCapability({
    db,
    familyId,
    userId: actor.id,
    capability: "quota.manage",
  });
  if (!allowed) throw forbiddenError();
  return context;
}

export async function assertQuotaCreateReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  requestId?: string;
}): Promise<void> {
  const { db, actor, familyId, requestId } = params;
  if (!isUuid(familyId)) throw notFoundOrNoAccessError();
  const context = await requireActiveFamilyMembership(db, actor, familyId);
  if (!requestId) return;
  if (!isUuid(requestId)) throw notFoundOrNoAccessError();
  const request = await db.quotaRequest.findFirst({
    where: { id: requestId, familyId },
    select: { userId: true },
  });
  if (!request || request.userId !== context.actor.id) throw notFoundOrNoAccessError();
}

export async function assertQuotaRequestReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  requestId: string;
  mode: "requester" | "manager";
}): Promise<void> {
  const { db, actor, familyId, requestId, mode } = params;
  if (!isUuid(familyId) || !isUuid(requestId)) throw notFoundOrNoAccessError();
  if (mode === "manager") {
    await requireQuotaManagerAccess(db, actor, familyId);
  } else {
    await requireActiveFamilyMembership(db, actor, familyId);
  }
  const request = await db.quotaRequest.findFirst({
    where: { id: requestId, familyId },
    select: { userId: true },
  });
  if (!request) throw notFoundOrNoAccessError();
  if (mode === "requester" && request.userId !== actor.id) throw notFoundOrNoAccessError();
}

export async function assertQuotaAdjustReplayAccess(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  targetUserId: string;
}): Promise<void> {
  const { db, actor, familyId, targetUserId } = params;
  if (!isUuid(familyId) || !isUuid(targetUserId)) throw notFoundOrNoAccessError();
  await requireQuotaManagerAccess(db, actor, familyId);
  const target = await db.membership.findUnique({
    where: { familyId_userId: { familyId, userId: targetUserId } },
    select: { id: true },
  });
  if (!target) throw notFoundOrNoAccessError();
}

export async function getFamilyQuotas(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  query: GetFamilyQuotasQuery;
}): Promise<FamilyQuotasView> {
  const { db, actor, familyId, query } = params;
  if (!isUuid(familyId)) throw notFoundOrNoAccessError();
  const context = await requireFamilyMemberOrSuperAdmin(db, actor, familyId);
  const targetUserId = query.userId ?? actor.id;
  if (!isUuid(targetUserId)) throw notFoundOrNoAccessError();
  if (targetUserId !== actor.id && !context.isSuperAdmin) {
    const canViewOthers =
      Boolean(context.membership?.roles.includes("family_owner")) ||
      (await actorHasCapability({
        db,
        familyId,
        userId: actor.id,
        capability: "quota.manage",
      }));
    if (!canViewOthers) throw forbiddenError();
  }
  const targetMembership = await db.membership.findUnique({
    where: { familyId_userId: { familyId, userId: targetUserId } },
    select: { id: true },
  });
  if (!targetMembership) throw notFoundOrNoAccessError();

  const [rows, usage, storage] = await Promise.all([
    db.quota.findMany({ where: { familyId, userId: targetUserId } }),
    resolveQuotaUsage({ db, familyId, userId: targetUserId }),
    getStoragePoolView(db, familyId),
  ]);
  const rowByFeature = new Map(rows.map((row) => [row.feature, row]));
  const quotas: QuotaFeatureView[] = QUOTA_FEATURES.map((feature) => {
    const row = rowByFeature.get(feature);
    const used = Math.max(0, usage[feature] ?? 0);
    const ceiling = row?.ceiling ?? DEFAULT_QUOTA_CEILINGS[feature];
    return {
      feature,
      used,
      ceiling,
      remaining: computeQuotaRemaining(used, ceiling),
      revision: row?.revision ?? 1,
    };
  });
  return {
    familyId,
    userId: targetUserId,
    quotas,
    mediaCaps: QUOTA_MEDIA_CAPS,
    storage,
  };
}

export async function listQuotaRequests(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  query: ListQuotaRequestsQuery;
}): Promise<{
  requests: QuotaRequestView[];
  pageInfo: { nextCursor: string | null; hasMore: boolean };
}> {
  const { db, actor, familyId, query } = params;
  if (!isUuid(familyId)) throw notFoundOrNoAccessError();
  const context = await requireFamilyMemberOrSuperAdmin(db, actor, familyId);
  let canViewAll =
    context.isSuperAdmin || Boolean(context.membership?.roles.includes("family_owner"));
  if (!canViewAll) {
    canViewAll = await actorHasCapability({
      db,
      familyId,
      userId: actor.id,
      capability: "quota.manage",
    });
  }
  if (!canViewAll && query.userId && query.userId !== actor.id) {
    throw forbiddenError();
  }
  const filterUserId = canViewAll ? query.userId : actor.id;
  const scopeKey = canViewAll ? `all:${filterUserId ?? "*"}` : `self:${actor.id}`;
  const limit = query.limit ?? 20;
  const cursorScope = `quota-requests:${familyId}:${scopeKey}:${query.status ?? "*"}:${query.feature ?? "*"}`;
  const cursor = query.cursor ? decodeTimeIdCursor(cursorScope, query.cursor) : null;
  const rows = await db.quotaRequest.findMany({
    where: {
      familyId,
      ...(filterUserId ? { userId: filterUserId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.feature ? { feature: query.feature } : {}),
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
    requests: page.map(toQuotaRequestView),
    pageInfo: {
      nextCursor:
        hasMore && last
          ? encodeTimeIdCursor(cursorScope, { createdAt: last.createdAt, id: last.id })
          : null,
      hasMore,
    },
  };
}

export async function createQuotaRequest(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  input: CreateQuotaRequestInput;
  requestId: string;
}): Promise<QuotaRequestView> {
  const { db, actor, familyId, input, requestId } = params;
  if (!isUuid(familyId)) throw notFoundOrNoAccessError();
  try {
    return await db.$transaction(async (tx) => {
      await acquireTransactionAdvisoryLock(tx, `quota-family:${familyId}`);
      const member = await requireActiveFamilyMembership(tx, actor, familyId);
      const actorId = member.actor.id;
      const existingQuota = await tx.quota.findUnique({
        where: { familyId_userId_feature: { familyId, userId: actorId, feature: input.feature } },
      });
      const currentCeiling = existingQuota?.ceiling ?? DEFAULT_QUOTA_CEILINGS[input.feature];
      if (input.requestedCeiling <= currentCeiling) {
        throw validationFailedError([
          { field: "requestedCeiling", code: "MUST_EXCEED_CURRENT_CEILING" },
        ]);
      }
      const openKey = quotaOpenKey(familyId, actorId, input.feature);
      const existingPending = await tx.quotaRequest.findUnique({ where: { openKey } });
      if (existingPending) throw quotaRequestPendingError();
      const now = new Date();
      const request = await tx.quotaRequest.create({
        data: {
          id: randomUUID(),
          familyId,
          userId: actorId,
          feature: input.feature,
          requestedCeiling: input.requestedCeiling,
          reason: input.reason ?? null,
          status: "pending",
          openKey,
          revision: 1,
          createdAt: now,
          updatedAt: now,
        },
      });
      await writeAuditEvent(tx, {
        action: QUOTA_AUDIT_ACTIONS.request,
        actorUserId: actorId,
        actorRoleSummary: actorRoleSummary(member.actor, member.membership.roles),
        familyId,
        targetType: "quota_request",
        targetId: request.id,
        outcome: "success",
        requestId,
        changeSummary: {
          feature: input.feature,
          requestedCeiling: input.requestedCeiling,
          currentCeiling,
          status: "pending",
          requestRevision: 1,
        },
      });
      return toQuotaRequestView(request);
    }, DB_TRANSACTION_OPTIONS);
  } catch (error) {
    if (isP2002(error)) throw quotaRequestPendingError();
    throw error;
  }
}

export async function cancelQuotaRequest(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  requestId: string;
  input: CancelQuotaRequestInput;
  requestIdForAudit: string;
}): Promise<QuotaRequestView> {
  const { db, actor, familyId, requestId, input, requestIdForAudit } = params;
  if (!isUuid(familyId) || !isUuid(requestId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `quota-family:${familyId}`);
    const member = await requireActiveFamilyMembership(tx, actor, familyId);
    const request = await tx.quotaRequest.findFirst({ where: { id: requestId, familyId } });
    if (!request || request.userId !== member.actor.id) throw notFoundOrNoAccessError();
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
    const updated = await tx.quotaRequest.update({
      where: { id: request.id },
      data: {
        status: "cancelled",
        openKey: null,
        closedAt: now,
        revision: { increment: 1 },
      },
    });
    await writeAuditEvent(tx, {
      action: QUOTA_AUDIT_ACTIONS.requestCancel,
      actorUserId: member.actor.id,
      actorRoleSummary: actorRoleSummary(member.actor, member.membership.roles),
      familyId,
      targetType: "quota_request",
      targetId: request.id,
      outcome: "success",
      requestId: requestIdForAudit,
      changeSummary: {
        feature: request.feature,
        requestedCeiling: request.requestedCeiling,
        previousStatus: request.status,
        newStatus: "cancelled",
        requestRevisionBefore: request.revision,
        requestRevisionAfter: updated.revision,
      },
    });
    return toQuotaRequestView(updated);
  }, DB_TRANSACTION_OPTIONS);
}

export async function approveQuotaRequest(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  requestId: string;
  input: ApproveQuotaRequestInput;
  requestIdForAudit: string;
}): Promise<ApproveQuotaRequestResult> {
  const { db, actor, familyId, requestId, input, requestIdForAudit } = params;
  if (!isUuid(familyId) || !isUuid(requestId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `quota-family:${familyId}`);
    const manager = await requireQuotaManagerAccess(tx, actor, familyId);
    const request = await tx.quotaRequest.findFirst({ where: { id: requestId, familyId } });
    if (!request) throw notFoundOrNoAccessError();
    if (request.status !== "pending") {
      throw stateConflictError("คำขอนี้ไม่ได้อยู่ในสถานะรอพิจารณา");
    }
    if (request.revision !== input.expectedRequestRevision) throw revisionConflictError();
    const requesterMembership = await tx.membership.findUnique({
      where: { familyId_userId: { familyId, userId: request.userId } },
      select: { id: true },
    });
    if (!requesterMembership) {
      throw stateConflictError("ผู้ขอไม่ได้เป็นสมาชิกของครอบครัวนี้แล้ว");
    }
    const currentQuota = await ensureQuotaRow(
      tx,
      familyId,
      request.userId,
      request.feature as QuotaFeature,
    );
    const now = new Date();
    const quota = await tx.quota.update({
      where: { id: currentQuota.id },
      data: { ceiling: input.grantedCeiling, revision: { increment: 1 } },
    });
    const updatedRequest = await tx.quotaRequest.update({
      where: { id: request.id },
      data: {
        status: "approved",
        grantedCeiling: input.grantedCeiling,
        decidedByUserId: actor.id,
        decidedAt: now,
        decisionReason: null,
        closedAt: now,
        openKey: null,
        revision: { increment: 1 },
      },
    });
    await writeAuditEvent(tx, {
      action: QUOTA_AUDIT_ACTIONS.decision,
      actorUserId: actor.id,
      actorRoleSummary: actorRoleSummary(actor, manager.membership?.roles),
      familyId,
      targetType: "quota_request",
      targetId: request.id,
      outcome: "success",
      requestId: requestIdForAudit,
      changeSummary: {
        requesterUserId: request.userId,
        feature: request.feature,
        requestedCeiling: request.requestedCeiling,
        grantedCeiling: input.grantedCeiling,
        previousStatus: "pending",
        newStatus: "approved",
        quotaCeilingBefore: currentQuota.ceiling,
        quotaCeilingAfter: quota.ceiling,
        quotaRevisionBefore: currentQuota.revision,
        quotaRevisionAfter: quota.revision,
        requestRevisionBefore: request.revision,
        requestRevisionAfter: updatedRequest.revision,
      },
    });
    return {
      request: toQuotaRequestView(updatedRequest),
      quota: toQuotaRecordView(quota),
    };
  }, DB_TRANSACTION_OPTIONS);
}

export async function rejectQuotaRequest(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  requestId: string;
  input: RejectQuotaRequestInput;
  requestIdForAudit: string;
}): Promise<QuotaRequestView> {
  const { db, actor, familyId, requestId, input, requestIdForAudit } = params;
  if (!isUuid(familyId) || !isUuid(requestId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `quota-family:${familyId}`);
    const manager = await requireQuotaManagerAccess(tx, actor, familyId);
    const request = await tx.quotaRequest.findFirst({ where: { id: requestId, familyId } });
    if (!request) throw notFoundOrNoAccessError();
    if (request.status !== "pending") {
      throw stateConflictError("คำขอนี้ไม่ได้อยู่ในสถานะรอพิจารณา");
    }
    if (request.revision !== input.expectedRequestRevision) throw revisionConflictError();
    const now = new Date();
    const updated = await tx.quotaRequest.update({
      where: { id: request.id },
      data: {
        status: "rejected",
        grantedCeiling: null,
        decidedByUserId: actor.id,
        decidedAt: now,
        decisionReason: input.reason ?? null,
        closedAt: now,
        openKey: null,
        revision: { increment: 1 },
      },
    });
    await writeAuditEvent(tx, {
      action: QUOTA_AUDIT_ACTIONS.decision,
      actorUserId: actor.id,
      actorRoleSummary: actorRoleSummary(actor, manager.membership?.roles),
      familyId,
      targetType: "quota_request",
      targetId: request.id,
      outcome: "success",
      reason: input.reason ?? null,
      requestId: requestIdForAudit,
      changeSummary: {
        requesterUserId: request.userId,
        feature: request.feature,
        requestedCeiling: request.requestedCeiling,
        grantedCeiling: null,
        previousStatus: "pending",
        newStatus: "rejected",
        requestRevisionBefore: request.revision,
        requestRevisionAfter: updated.revision,
      },
    });
    return toQuotaRequestView(updated);
  }, DB_TRANSACTION_OPTIONS);
}

export async function directAdjustQuota(params: {
  db: PrismaClient;
  actor: User;
  familyId: string;
  targetUserId: string;
  feature: QuotaFeature;
  input: DirectAdjustQuotaInput;
  requestId: string;
}): Promise<DirectAdjustQuotaResult> {
  const { db, actor, familyId, targetUserId, feature, input, requestId } = params;
  if (!isUuid(familyId) || !isUuid(targetUserId)) throw notFoundOrNoAccessError();
  return db.$transaction(async (tx) => {
    await acquireTransactionAdvisoryLock(tx, `quota-family:${familyId}`);
    const manager = await requireQuotaManagerAccess(tx, actor, familyId);
    const targetMembership = await tx.membership.findUnique({
      where: { familyId_userId: { familyId, userId: targetUserId } },
      select: { id: true },
    });
    if (!targetMembership) throw notFoundOrNoAccessError();
    const currentQuota = await ensureQuotaRow(tx, familyId, targetUserId, feature);
    if (currentQuota.revision !== input.expectedRevision) throw revisionConflictError();
    const now = new Date();
    const updatedQuota = await tx.quota.update({
      where: { id: currentQuota.id },
      data: { ceiling: input.ceiling, revision: { increment: 1 } },
    });
    const openKey = quotaOpenKey(familyId, targetUserId, feature);
    const pending = await tx.quotaRequest.findUnique({ where: { openKey } });
    let closedRequest: QuotaRequestView | null = null;
    if (
      pending &&
      pending.status === "pending" &&
      doesCeilingSatisfyRequest(pending.requestedCeiling, input.ceiling)
    ) {
      const closed = await tx.quotaRequest.update({
        where: { id: pending.id },
        data: {
          status: "received",
          grantedCeiling: input.ceiling,
          decidedByUserId: actor.id,
          decidedAt: now,
          closedAt: now,
          openKey: null,
          revision: { increment: 1 },
        },
      });
      closedRequest = toQuotaRequestView(closed);
    }
    await writeAuditEvent(tx, {
      action: QUOTA_AUDIT_ACTIONS.quotaChange,
      actorUserId: actor.id,
      actorRoleSummary: actorRoleSummary(actor, manager.membership?.roles),
      familyId,
      targetType: "user",
      targetId: targetUserId,
      outcome: "success",
      requestId,
      changeSummary: {
        feature,
        previousCeiling: currentQuota.ceiling,
        newCeiling: updatedQuota.ceiling,
        quotaRevisionBefore: currentQuota.revision,
        quotaRevisionAfter: updatedQuota.revision,
        closedRequestId: closedRequest?.requestId ?? null,
        closedRequestStatus: closedRequest?.status ?? null,
      },
    });
    return {
      quota: toQuotaRecordView(updatedQuota),
      closedRequest,
    };
  }, DB_TRANSACTION_OPTIONS);
}

/**
 * Domain enforcement helper for future Board/Memory/Capsule create actions:
 * serializes against quota mutations, includes drafts/archives via the usage
 * resolver, and rejects at the ceiling before the container row is inserted.
 */
export async function assertQuotaAllowsNewItem(params: {
  tx: Prisma.TransactionClient;
  familyId: string;
  userId: string;
  feature: QuotaFeature;
}): Promise<void> {
  const { tx, familyId, userId, feature } = params;
  await acquireTransactionAdvisoryLock(tx, `quota-family:${familyId}`);
  const quota = await ensureQuotaRow(tx, familyId, userId, feature);
  const usage = await resolveQuotaUsage({ db: tx, familyId, userId });
  if (!canCreateQuotaItem(usage[feature] ?? 0, quota.ceiling)) {
    throw quotaCountFullError();
  }
}
